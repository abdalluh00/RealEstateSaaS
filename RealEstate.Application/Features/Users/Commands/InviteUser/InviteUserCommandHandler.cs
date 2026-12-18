using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Users.Commands.InviteUser
{
    public sealed class InviteUserCommandHandler(
     IUserRepository users, IUnitOfWork uow, ITenantService tenant, InvitationDelivery delivery)
     : IRequestHandler<InviteUserCommand, ApiResponse<InviteResultDto>>
    {
        public async Task<ApiResponse<InviteResultDto>> Handle(InviteUserCommand cmd, CancellationToken ct)
        {
            if (!UserHierarchy.CanManage(tenant.Role, cmd.Role))
                throw new ForbiddenException("لا تملك صلاحية دعوة مستخدم بهذا الدور");

            var email = cmd.Email.Trim();
            // login finds accounts by email alone, so an email can exist once across all companies
            if (await users.AnyAsync(u => u.Email == email, ct))
                throw new ConflictException("هذا البريد الإلكتروني مسجل بالفعل");

            var user = new User
            {
                Id = Guid.NewGuid(),
                FullName = cmd.FullName.Trim(),
                Email = email,
                Phone = cmd.Phone.Trim(),
                Role = cmd.Role,
                CompanyId = cmd.CompanyId,
                PasswordHash = string.Empty,
                IsActive = true,
                IsInvitationAccepted = false
            };
            delivery.Issue(user);

            users.Add(user);
            await uow.SaveChangesAsync(ct);

            var result = await delivery.DeliverAsync(user);
            return ApiResponse<InviteResultDto>.Ok(result,
                result.DeliveredByWhatsApp ? "تم إرسال الدعوة عبر واتساب" : "تم إنشاء الدعوة");
        }
    }
}