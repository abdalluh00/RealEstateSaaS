using FluentValidation;

namespace RealEstate.Application.Features.Cheques.Commands.ReplaceCheque
{
    public sealed class ReplaceChequeCommandValidator
        : AbstractValidator<ReplaceChequeCommand>
    {
        public ReplaceChequeCommandValidator()
        {
            RuleFor(x => x.Id)
                .NotEmpty().WithMessage("معرف الشيك المرتد مطلوب");

            RuleFor(x => x.NewChequeNumber)
                .NotEmpty().WithMessage("رقم الشيك البديل مطلوب")
                .MaximumLength(100).WithMessage("رقم الشيك لا يتجاوز 100 حرف");

            RuleFor(x => x.NewBankName)
                .NotEmpty().WithMessage("اسم البنك مطلوب")
                .MaximumLength(200).WithMessage("اسم البنك لا يتجاوز 200 حرف");

            RuleFor(x => x.NewDueDate)
                .GreaterThan(DateTime.UtcNow)
                .WithMessage("تاريخ استحقاق الشيك البديل يجب أن يكون في المستقبل");

            RuleFor(x => x.Notes)
                .MaximumLength(600).WithMessage("الملاحظات لا تتجاوز 600 حرف");
        }
    }
}