using FluentValidation;

namespace RealEstate.Application.Features.Cheques.Commands.CancelCheque
{
    public sealed class CancelChequeCommandValidator : AbstractValidator<CancelChequeCommand>
    {
        public CancelChequeCommandValidator()
        {
            RuleFor(x => x.Id).NotEmpty().WithMessage("معرف الشيك مطلوب");
            RuleFor(x => x.Notes).MaximumLength(300)
                .WithMessage("سبب الإلغاء لا يتجاوز 300 حرف");
        }
    }
}