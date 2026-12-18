using FluentValidation;

namespace RealEstate.Application.Features.Companies.Commands.UpdateCompany
{
    public sealed class UpdateCompanyCommandValidator : AbstractValidator<UpdateCompanyCommand>
    {
        public UpdateCompanyCommandValidator()
        {
            RuleFor(x => x.Name).NotEmpty().WithMessage("اسم الشركة مطلوب")
                .MaximumLength(200).WithMessage("اسم الشركة لا يتجاوز 200 حرف");
            RuleFor(x => x.Phone).NotEmpty().WithMessage("رقم الهاتف مطلوب")
                .MaximumLength(20).WithMessage("رقم الهاتف لا يتجاوز 20 خانة");
        }
    }
}