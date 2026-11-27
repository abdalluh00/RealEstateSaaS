using FluentValidation;

namespace RealEstate.Application.Features.Properties.Queries.GetPropertiesByOwner
{
    public sealed class GetPropertiesByOwnerQueryValidator
        : AbstractValidator<GetPropertiesByOwnerQuery>
    {
        public GetPropertiesByOwnerQueryValidator()
        {
            RuleFor(x => x.OwnerId).NotEmpty().WithMessage("معرف المالك مطلوب");
            RuleFor(x => x.Page).GreaterThanOrEqualTo(1)
                .WithMessage("رقم الصفحة يجب أن يكون 1 أو أكثر");
            RuleFor(x => x.PageSize).InclusiveBetween(1, 100)
                .WithMessage("حجم الصفحة يجب أن يكون بين 1 و 100");
        }
    }
}