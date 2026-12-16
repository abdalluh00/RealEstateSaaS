using FluentValidation;

namespace RealEstate.Application.Features.Contracts.Queries.PreviewPaymentSchedule
{
    public sealed class PreviewPaymentScheduleQueryValidator
        : AbstractValidator<PreviewPaymentScheduleQuery>
    {
        public PreviewPaymentScheduleQueryValidator()
        {
            RuleFor(x => x.Amount).GreaterThan(0)
                .WithMessage("المبلغ يجب أن يكون أكبر من صفر");
            RuleFor(x => x.PaymentCycle).IsInEnum()
                .WithMessage("دورة الدفع غير صحيحة");
            RuleFor(x => x.EndDate).GreaterThan(x => x.StartDate)
                .WithMessage("تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية");
            RuleFor(x => x.EndDate)
                .LessThanOrEqualTo(x => x.StartDate.AddYears(30))
                .WithMessage("مدة العقد لا تتجاوز 30 سنة");
        }
    }
}