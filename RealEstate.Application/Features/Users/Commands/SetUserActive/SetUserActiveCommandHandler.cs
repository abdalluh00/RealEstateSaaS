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

namespace RealEstate.Application.Features.Users.Commands.DeactivateUser
{
    public sealed class SetUserActiveCommandHandler(
    IUserRepository users, IRefreshTokenRepository refreshTokens, IUnitOfWork uow, ITenantService tenant)
    : IRequestHandler<SetUserActiveCommand, ApiResponse<bool>>
    {
        public async Task<ApiResponse<bool>> Handle(SetUserActiveCommand cmd, CancellationToken ct)
        {
            var user = await users.Query().FirstOrDefaultAsync(
                    u => u.Id == cmd.Id && u.CompanyId == cmd.CompanyId, ct)
                ?? throw new NotFoundException("المستخدم", cmd.Id);

            if (user.Id == tenant.UserId)
                throw new ForbiddenException("لا يمكنك تعطيل حسابك");
            if (!UserHierarchy.CanManage(tenant.Role, user.Role))
                throw new ForbiddenException("لا تملك صلاحية إدارة هذا المستخدم");

            user.IsActive = cmd.IsActive;

            if (!cmd.IsActive)
                await refreshTokens.RevokeAllUserTokensAsync(user.Id, "user_deactivated", ct);   // signed out everywhere
            else
            {
                user.FailedLoginAttempts = 0;
                user.LockedUntil = null;
            }

            await uow.SaveChangesAsync(ct);
            return ApiResponse<bool>.Ok(true, cmd.IsActive ? "تمت إعادة تفعيل المستخدم" : "تم تعطيل المستخدم");
        }
    }
}
