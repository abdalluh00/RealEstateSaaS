using MediatR;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Cheques.Commands.ReplaceCheque
{
    public sealed class ReplaceChequeCommandHandler
        : IRequestHandler<ReplaceChequeCommand, ApiResponse<Guid>>
    {
        private readonly IChequeRepository _cheques;
        private readonly IUnitOfWork _uow;

        public ReplaceChequeCommandHandler(IChequeRepository cheques, IUnitOfWork uow)
        {
            _cheques = cheques;
            _uow = uow;
        }

        public async Task<ApiResponse<Guid>> Handle(
            ReplaceChequeCommand cmd, CancellationToken ct)
        {
            var bounced = await _cheques.GetByIdForCommandAsync(cmd.Id, cmd.CompanyId, ct)
                ?? throw new NotFoundException("الشيك", cmd.Id);

            if (bounced.Status != ChequeStatus.Bounced)
                throw new ConflictException("يمكن استبدال الشيكات المرتجعة فقط");

            if (bounced.ReplacedByChequeId.HasValue)
                throw new ConflictException("تم استبدال هذا الشيك مسبقاً");

            var number = cmd.NewChequeNumber.Trim();
            var bank = cmd.NewBankName.Trim();

            var duplicate = await _cheques.AnyAsync(
                c => c.CompanyId == cmd.CompanyId
                  && c.ChequeNumber == number
                  && c.BankName == bank
                  && c.Status != ChequeStatus.Cancelled, ct);
            if (duplicate)
                throw new ConflictException("يوجد شيك مسجل بنفس الرقم والبنك");

            var replacement = new Cheque
            {
                ContractId = bounced.ContractId,
                CompanyId = bounced.CompanyId,
                ChequeNumber = number,
                BankName = bank,
                Amount = bounced.Amount,
                DueDate = cmd.NewDueDate,
                ChequeOrder = bounced.ChequeOrder,
                PaymentId = bounced.PaymentId,
                Notes = string.IsNullOrWhiteSpace(cmd.Notes) ? null : cmd.Notes.Trim(),
                Status = ChequeStatus.Pending
            };

            // the Id is generated in code, so the link can be set before one atomic save
            bounced.ReplacedByChequeId = replacement.Id;
            _cheques.Add(replacement);
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<Guid>.Ok(replacement.Id, "تم إنشاء الشيك البديل بنجاح");
        }
    }
}