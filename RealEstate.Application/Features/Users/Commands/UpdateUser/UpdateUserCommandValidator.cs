using FluentValidation;
using RealEstate.Domain.Common.Enums;
using System;
using System.Collections.Generic;
using System.Text;

namespace RealEstate.Application.Features.Users.Commands.UpdateUser
{
    public sealed class UpdateUserCommandValidator : AbstractValidator<UpdateUserCommand>
    {
        public UpdateUserCommandValidator()
        {
            RuleFor(x => x.Id).NotEmpty().WithMessage("معرف المستخدم مطلوب");
            RuleFor(x => x.FullName).NotEmpty().WithMessage("الاسم مطلوب")
                .MaximumLength(200).WithMessage("الاسم لا يتجاوز 200 حرف");
            RuleFor(x => x.Phone).Matches(@"^05\d{8}$").WithMessage("رقم الجوال غير صحيح — مثال: 0501234567");
            RuleFor(x => x.Role).IsInEnum().WithMessage("الدور غير صحيح")
                .NotEqual(UserRole.Owner).WithMessage("لا يمكن تعيين دور المالك");
        }
    }
}
