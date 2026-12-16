using MediatR;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Cheques.Commands.CancelCheque
{
    public sealed class CancelChequeCommandHandler
        : IRequestHandler<CancelChequeCommand, ApiResponse<bool>>
    {
        private readonly IChequeRepository _cheques;
        private readonly IUnitOfWork _uow;

        public CancelChequeCommandHandler(
            IChequeRepository cheques,
            IUnitOfWork uow)
        {
            _cheques = cheques;
            _uow = uow;
        }

        public async Task<ApiResponse<bool>> Handle(
            CancelChequeCommand cmd,
            CancellationToken ct)
        {
            var cheque = await _cheques.GetByIdForCommandAsync(cmd.Id, cmd.CompanyId, ct)
     ?? throw new NotFoundException("الشيك", cmd.Id);

            if (cheque.Status != ChequeStatus.Pending)
                throw new ConflictException("يمكن إلغاء الشيكات المعلقة فقط");

            cheque.Status = ChequeStatus.Cancelled;
            cheque.CancelledAt = DateTime.UtcNow;

            // append the reason: existing notes are kept
            if (!string.IsNullOrWhiteSpace(cmd.Notes))
            {
                var reason = $"سبب الإلغاء: {cmd.Notes.Trim()}";
                cheque.Notes = string.IsNullOrWhiteSpace(cheque.Notes)
                    ? reason : $"{cheque.Notes}\n{reason}";
            }

            await _uow.SaveChangesAsync(ct);

            return ApiResponse<bool>.Ok(true, "تم إلغاء الشيك بنجاح");
        }
    }
}