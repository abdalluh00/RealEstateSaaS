using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Contracts.Commands.CancelContract
{
    public sealed class CancelContractCommandHandler
        : IRequestHandler<CancelContractCommand, ApiResponse<bool>>
    {
        private readonly IContractRepository _contracts;
        private readonly IChequeRepository _cheques;
        private readonly IPaymentRepository _payments;
        private readonly IPropertyRepository _properties;
        private readonly IUnitOfWork _uow;

        public CancelContractCommandHandler(
            IContractRepository contracts,
            IChequeRepository cheques,
            IPaymentRepository payments,
            IPropertyRepository properties,
            IUnitOfWork uow)
        {
            _contracts = contracts;
            _cheques = cheques;
            _payments = payments;
            _properties = properties;
            _uow = uow;
        }

        public async Task<ApiResponse<bool>> Handle(
            CancelContractCommand cmd,
            CancellationToken ct)
        {
            var contract = await _contracts.GetByIdForCommandAsync(
                cmd.Id, cmd.CompanyId, ct);

            if (contract is null)
                throw new NotFoundException("العقد", cmd.Id);

            if (contract.ContractStatus != ContractStatus.Active)
                throw new ConflictException("يمكن إلغاء العقود النشطة فقط");

            contract.ContractStatus = ContractStatus.Cancelled;
            contract.CancellationReason = cmd.CancellationReason;
            contract.CancelledAt = DateTime.UtcNow;

            // ── Reset property status to Available ────────
            var property = await _properties.GetByIdForDeleteAsync(
                contract.PropertyId, cmd.CompanyId, ct);

            if (property is not null)
                property.PropertyStatus = PropertyStatus.Available;
            // installments not yet paid or overdue no longer apply; overdue ones stay as recorded debt
            var upcoming = await _payments.Query()
                .Where(p => p.ContractId == contract.Id && p.PaymentStatus == PaymentStatus.Pending)
                .ToListAsync(ct);
            foreach (var p in upcoming) p.PaymentStatus = PaymentStatus.Cancelled;

            // pending cheques of a cancelled contract are void; deposited ones are with the bank and stay as they are
            var pendingCheques = await _cheques.Query()
                .Where(c => c.ContractId == contract.Id && c.Status == ChequeStatus.Pending)
                .ToListAsync(ct);
            foreach (var ch in pendingCheques)
            {
                ch.Status = ChequeStatus.Cancelled;
                ch.CancelledAt = DateTime.UtcNow;
            }

            await _uow.SaveChangesAsync(ct);

            return ApiResponse<bool>.Ok(true, "تم إلغاء العقد بنجاح");
        }
    }
}