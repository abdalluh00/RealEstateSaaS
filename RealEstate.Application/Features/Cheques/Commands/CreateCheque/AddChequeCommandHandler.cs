using MediatR;
using RealEstate.Application.Features.Cheques.Commands.CreateCheque;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

public sealed class AddChequeCommandHandler
    : IRequestHandler<AddChequeCommand, ApiResponse<Guid>>
{
    private readonly IChequeRepository _cheques;
    private readonly IContractRepository _contracts;
    private readonly IUnitOfWork _uow;
    private readonly IPaymentRepository _payments;

    public AddChequeCommandHandler(
        IChequeRepository cheques, IContractRepository contracts, IUnitOfWork uow, IPaymentRepository payments)
    {
        _cheques = cheques; _contracts = contracts; _uow = uow; _payments = payments;
    }

    public async Task<ApiResponse<Guid>> Handle(AddChequeCommand cmd, CancellationToken ct)
    {
        var contract = await _contracts.FirstOrDefaultAsync(
            c => c.Id == cmd.ContractId && c.CompanyId == cmd.CompanyId, ct)
            ?? throw new NotFoundException("العقد", cmd.ContractId);

        if (contract.ContractStatus != ContractStatus.Active)
            throw new ConflictException("يمكن إضافة الشيكات للعقود النشطة فقط");
        if (cmd.PaymentId.HasValue)
        {
            var payment = await _payments.FirstOrDefaultAsync(
                p => p.Id == cmd.PaymentId.Value
                  && p.CompanyId == cmd.CompanyId
                  && p.ContractId == cmd.ContractId, ct)
                ?? throw new NotFoundException("الدفعة", cmd.PaymentId.Value);

            if (payment.PaymentStatus is not (PaymentStatus.Pending or PaymentStatus.Overdue))
                throw new ConflictException("يمكن ربط الشيك بدفعة غير مسددة فقط");

            if (payment.Amount != cmd.Amount)
                throw new ConflictException(
                    $"مبلغ الشيك يجب أن يساوي مبلغ الدفعة ({payment.Amount:N2})");

            if (await _cheques.AnyAsync(
                    c => c.PaymentId == payment.Id
                      && c.Status != ChequeStatus.Cancelled
                      && c.Status != ChequeStatus.Bounced, ct))
                throw new ConflictException("الدفعة مرتبطة بشيك آخر بالفعل");
        }

        var number = cmd.ChequeNumber.Trim();
        var bank = cmd.BankName.Trim();

        // cancelled and bounced cheques don't hold their order
        var orderTaken = await _cheques.AnyAsync(
            c => c.ContractId == cmd.ContractId
              && c.ChequeOrder == cmd.ChequeOrder
              && c.Status != ChequeStatus.Cancelled
              && c.Status != ChequeStatus.Bounced, ct);
        if (orderTaken)
            throw new ConflictException("ترتيب الشيك مستخدم بالفعل في هذا العقد");

        // the same physical cheque entered twice would be counted as money twice
        var duplicate = await _cheques.AnyAsync(
            c => c.CompanyId == cmd.CompanyId
              && c.ChequeNumber == number
              && c.BankName == bank
              && c.Status != ChequeStatus.Cancelled, ct);
        if (duplicate)
            throw new ConflictException("يوجد شيك مسجل بنفس الرقم والبنك");

        var cheque = new Cheque
        {
            ContractId = cmd.ContractId,
            CompanyId = cmd.CompanyId,
            ChequeNumber = number,
            BankName = bank,
            Amount = cmd.Amount,
            PaymentId = cmd.PaymentId,
            DueDate = cmd.DueDate,
            ChequeOrder = cmd.ChequeOrder,
            Notes = string.IsNullOrWhiteSpace(cmd.Notes) ? null : cmd.Notes.Trim(),
            Status = ChequeStatus.Pending
        };

        _cheques.Add(cheque);
        await _uow.SaveChangesAsync(ct);

        return ApiResponse<Guid>.Ok(cheque.Id, "تم إضافة الشيك بنجاح");
    }
}