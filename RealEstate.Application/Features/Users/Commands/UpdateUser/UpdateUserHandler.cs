using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Users.Commands.UpdateUser
{
    public sealed class UpdateUserCommandHandler(IUserRepository users, IUnitOfWork uow, ITenantService tenant)
     : IRequestHandler<UpdateUserCommand, ApiResponse<bool>>
    {
        public async Task<ApiResponse<bool>> Handle(UpdateUserCommand cmd, CancellationToken ct)
        {
            var user = await users.Query().FirstOrDefaultAsync(
                    u => u.Id == cmd.Id && u.CompanyId == cmd.CompanyId, ct)
                ?? throw new NotFoundException("المستخدم", cmd.Id);

            if (user.Id == tenant.UserId)
                throw new ForbiddenException("لا يمكنك تعديل حسابك من هذه الشاشة");

            // both the current role and the new one must be ones the caller may manage
            if (!UserHierarchy.CanManage(tenant.Role, user.Role) || !UserHierarchy.CanManage(tenant.Role, cmd.Role))
                throw new ForbiddenException("لا تملك صلاحية تعديل هذا المستخدم أو منحه هذا الدور");

            user.FullName = cmd.FullName.Trim();
            user.Phone = cmd.Phone.Trim();
            user.Role = cmd.Role;      // takes effect at the user's next token refresh (within 15 minutes)

            await uow.SaveChangesAsync(ct);
            return ApiResponse<bool>.Ok(true, "تم تحديث المستخدم بنجاح");
        }
    }
}