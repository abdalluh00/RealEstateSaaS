using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Cheques.Commands.ClearCheque
{
    public sealed class ClearChequeCommandHandler
        : IRequestHandler<ClearChequeCommand, ApiResponse<bool>>
    {
        private readonly IChequeRepository _cheques;
        private readonly IUnitOfWork _uow;
        private readonly IPaymentRepository _payments;
        public ClearChequeCommandHandler(
            IChequeRepository cheques,
            IUnitOfWork uow,
            IPaymentRepository payments)
        {
            _cheques = cheques;
            _uow = uow;
            _payments = payments;
        }

        public async Task<ApiResponse<bool>> Handle(
            ClearChequeCommand cmd,
            CancellationToken ct)
        {
            var cheque = await _cheques.GetByIdForCommandAsync(cmd.Id, cmd.CompanyId, ct)
     ?? throw new NotFoundException("الشيك", cmd.Id);

            if (cheque.Status != ChequeStatus.Deposited)
                throw new ConflictException("يمكن تصفية الشيكات المودعة فقط");

            var now = DateTime.UtcNow;
            cheque.Status = ChequeStatus.Cleared;
            cheque.ClearedAt = now;

            // the money arrived: the installment this cheque pays becomes paid in the same save;
            // a payment already paid by hand, or cancelled with its contract, is left alone
            if (cheque.PaymentId.HasValue)
            {
                var payment = await _payments.GetByIdForCommandAsync(
                    cheque.PaymentId.Value, cmd.CompanyId, ct);

                if (payment is not null &&
                    (payment.PaymentStatus is PaymentStatus.Pending or PaymentStatus.Overdue))
                {
                    payment.PaymentStatus = PaymentStatus.Paid;
                    payment.PaidDate = now;
                    payment.PaymentMethod = PaymentMethod.Cheque;
                    payment.Reference = cheque.ChequeNumber;
                }
            }

            await _uow.SaveChangesAsync(ct);
            return ApiResponse<bool>.Ok(true, "تم تصفية الشيك بنجاح");
        }
    }
}