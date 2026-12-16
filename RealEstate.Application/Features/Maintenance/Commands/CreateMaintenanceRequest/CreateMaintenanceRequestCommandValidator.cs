using FluentValidation;

namespace RealEstate.Application.Features.Maintenance.Commands.CreateMaintenanceRequest
{
    public sealed class CreateMaintenanceRequestCommandValidator
        : AbstractValidator<CreateMaintenanceRequestCommand>
    {
        public CreateMaintenanceRequestCommandValidator()
        {
            RuleFor(x => x.Title)
                .NotEmpty().WithMessage("عنوان الطلب مطلوب")
                .MaximumLength(200).WithMessage("العنوان لا يتجاوز 200 حرف");
            // CreateMaintenanceRequestCommandValidator
            RuleFor(x => x.Description).MaximumLength(2000)
                .WithMessage("الوصف لا يتجاوز 2000 حرف");

            RuleFor(x => x.ContractorName).MaximumLength(200)
                .WithMessage("اسم المقاول لا يتجاوز 200 حرف");
            RuleFor(x => x.ContractorPhone).MaximumLength(20)
                .WithMessage("رقم جوال المقاول لا يتجاوز 20 خانة");

            RuleFor(x => x.Category)
                .IsInEnum().WithMessage("تصنيف الطلب غير صحيح");

            RuleFor(x => x.Priority)
                .IsInEnum().WithMessage("أولوية الطلب غير صحيحة");
        }
    }
}