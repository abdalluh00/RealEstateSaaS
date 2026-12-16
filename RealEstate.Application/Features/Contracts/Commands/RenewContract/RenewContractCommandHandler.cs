using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Contracts.Commands.RenewContract
{
    public sealed class RenewContractCommandHandler
    : IRequestHandler<RenewContractCommand, ApiResponse<Guid>>
    {
        private readonly IContractRepository _contracts;
        private readonly IPaymentRepository _payments;
        private readonly IPaymentGeneratorService _paymentGenerator;
        private readonly IUnitOfWork _uow;
        private readonly IContractNumberGenerator _numberGenerator;
        private readonly IPropertyRepository _properties;

        public RenewContractCommandHandler(
            IContractRepository contracts, IPaymentRepository payments,
            IPaymentGeneratorService paymentGenerator, IUnitOfWork uow,
            IPropertyRepository properties,
            IContractNumberGenerator numberGenerator)
        {
            _contracts = contracts; _payments = payments; _paymentGenerator = paymentGenerator;
            _uow = uow; _numberGenerator = numberGenerator; _properties = properties;
        }

        public async Task<ApiResponse<Guid>> Handle(
     RenewContractCommand cmd, CancellationToken ct)
        {
            var old = await _contracts.GetByIdForCommandAsync(cmd.Id, cmd.CompanyId, ct)
                ?? throw new NotFoundException("العقد", cmd.Id);

            if (old.ContractType != ContractType.Rent)
                throw new ConflictException("يمكن تجديد عقود الإيجار فقط");

            if (old.ContractStatus is not (ContractStatus.Active or ContractStatus.Expired))
                throw new ConflictException("يمكن تجديد العقود النشطة أو المنتهية فقط");

            if (old.PaymentCycle is not { } cycle)
                throw new ConflictException("العقد لا يحتوي على دورة دفع");

            // Validate property availability
            var property = await _properties.GetByIdForDeleteAsync(
                old.PropertyId, cmd.CompanyId, ct)
                ?? throw new NotFoundException("العقار", old.PropertyId);

            if (old.ContractStatus == ContractStatus.Expired)
            {
                // The property was released when the contract expired.
                // It must still be available for renewal.
                if (property.PropertyStatus != PropertyStatus.Available ||
                    await _contracts.HasOpenContractForPropertyAsync(
                        old.PropertyId, cmd.CompanyId, old.Id, ct))
                {
                    throw new ConflictException("العقار لم يعد متاحاً لتجديد هذا العقد");
                }
            }

            property.PropertyStatus = PropertyStatus.Rented;

            old.ContractStatus = ContractStatus.Renewed;

            // Cancel pending installments covered by the new contract period.
            var superseded = await _payments.Query()
                .Where(p => p.ContractId == old.Id
                         && p.PaymentStatus == PaymentStatus.Pending
                         && p.DueDate >= cmd.NewStartDate)
                .ToListAsync(ct);

            foreach (var p in superseded)
                p.PaymentStatus = PaymentStatus.Cancelled;

            var renewed = new Contract
            {
                ContractNumber = await _numberGenerator.GenerateAsync(cmd.CompanyId, ct),
                ContractType = old.ContractType,
                ContractStatus = ContractStatus.Active,
                Amount = cmd.NewAmount,
                SecurityDeposit = old.SecurityDeposit,
                PaymentCycle = old.PaymentCycle,
                PaymentMethod = old.PaymentMethod,
                CommissionType = old.CommissionType,
                Commission = old.Commission,
                CommissionStatus = CommissionStatus.Pending,
                StartDate = cmd.NewStartDate,
                EndDate = cmd.NewEndDate,
                Notes = cmd.Notes,
                PropertyId = old.PropertyId,
                ClientId = old.ClientId,
                AgentId = old.AgentId,
                CompanyId = old.CompanyId,
                RenewedFromContractId = old.Id
            };

            _contracts.Add(renewed);

            _payments.AddRange(_paymentGenerator.Generate(
                renewed.Id,
                cmd.CompanyId,
                cmd.NewAmount,
                cmd.NewStartDate,
                cmd.NewEndDate,
                cycle));

            await _uow.SaveChangesAsync(ct);

            return ApiResponse<Guid>.Ok(renewed.Id, "تم تجديد العقد بنجاح");
        }
    }
}