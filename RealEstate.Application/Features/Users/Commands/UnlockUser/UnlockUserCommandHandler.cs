using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;
using System;
using System.Collections.Generic;
using System.Text;

namespace RealEstate.Application.Features.Users.Commands.UnlockUser
{
    public sealed class UnlockUserCommandHandler(IUserRepository users, IUnitOfWork uow, ITenantService tenant)
    : IRequestHandler<UnlockUserCommand, ApiResponse<bool>>
    {
        public async Task<ApiResponse<bool>> Handle(UnlockUserCommand cmd, CancellationToken ct)
        {
            var user = await users.Query().FirstOrDefaultAsync(
                    u => u.Id == cmd.Id && u.CompanyId == cmd.CompanyId, ct)
                ?? throw new NotFoundException("المستخدم", cmd.Id);

            if (!UserHierarchy.CanManage(tenant.Role, user.Role))
                throw new ForbiddenException("لا تملك صلاحية إدارة هذا المستخدم");

            user.FailedLoginAttempts = 0;
            user.LockedUntil = null;

            await uow.SaveChangesAsync(ct);
            return ApiResponse<bool>.Ok(true, "تم فك قفل الحساب");
        }
    }
}
