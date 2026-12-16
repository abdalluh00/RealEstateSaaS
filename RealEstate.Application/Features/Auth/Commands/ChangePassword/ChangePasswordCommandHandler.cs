using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;
using RealEstate.Shared.Helpers;

namespace RealEstate.Application.Features.Auth.Commands.ChangePassword
{
    public sealed class ChangePasswordCommandHandler
        : IRequestHandler<ChangePasswordCommand, ApiResponse<bool>>
    {
        private readonly IUserRepository _users;
        private readonly IUnitOfWork _uow;
        private readonly IRefreshTokenRepository _refreshTokens;
        private readonly IAuditLogger _audit;

        public ChangePasswordCommandHandler(
            IUserRepository users,
            IUnitOfWork uow,
            IRefreshTokenRepository refreshTokens,
            IAuditLogger audit)
        {
            _users = users;
            _uow = uow;
            _refreshTokens = refreshTokens;
            _audit = audit;
        }

        public async Task<ApiResponse<bool>> Handle(
            ChangePasswordCommand cmd,
            CancellationToken ct)
        {
            var user = await _users.GetByPasswordResetTokenAsync(cmd.Token, ct);

            if (user is null)
                throw new NotFoundException("رمز إعادة التعيين غير صحيح");

            if (user.PasswordResetExpiry < DateTime.UtcNow)
                throw new ConflictException("انتهت صلاحية رمز إعادة التعيين");

            user.PasswordHash = PasswordHelper.Hash(cmd.NewPassword);
            user.PasswordResetToken = null;
            user.PasswordResetExpiry = null;

            // Reset login security counters
            user.FailedLoginAttempts = 0;
            user.LockedUntil = null;

            // Revoke all existing refresh tokens
            await _refreshTokens.RevokeAllUserTokensAsync(
                user.Id,
                "password_changed",
                ct);

            await _uow.SaveChangesAsync(ct);

            await _audit.LogAsync(new AuditEntry("PasswordChanged", AuditOutcome.Succeeded)
            { CompanyId = user.CompanyId, UserId = user.Id, UserRole = user.Role.ToString() });

            return ApiResponse<bool>.Ok(true, "تم تغيير كلمة المرور بنجاح");
        }
    }
}