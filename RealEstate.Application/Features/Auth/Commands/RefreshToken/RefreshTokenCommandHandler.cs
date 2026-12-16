using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Users;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;
using RealEstate.Shared.Settings;
using Serilog;

namespace RealEstate.Application.Features.Auth.Commands.RefreshToken
{
    public sealed class RefreshTokenCommandHandler
        : IRequestHandler<RefreshTokenCommand, ApiResponse<LoginResponseDto>>
    {
        private readonly IRefreshTokenRepository _refreshTokens;
        private readonly IUnitOfWork _uow;
        private readonly IJwtService _jwt;
        private readonly IHttpContextAccessor _httpContext;
        private readonly ITokenService _tokenService;
        private readonly IAuditLogger _audit;
        private readonly JwtSettings _jwtSettings;

        public RefreshTokenCommandHandler(ITokenService tokenService,
            IRefreshTokenRepository refreshTokens,
            IUnitOfWork uow,
            IJwtService jwt,
            IHttpContextAccessor httpContext,
            IAuditLogger audit,
            IOptions<JwtSettings> jwtSettings)
        {
            _refreshTokens = refreshTokens;
            _uow = uow;
            _jwt = jwt;
            _httpContext = httpContext;
            _tokenService = tokenService;
            _audit = audit;
            _jwtSettings = jwtSettings.Value;
        }

        public async Task<ApiResponse<LoginResponseDto>> Handle(
            RefreshTokenCommand cmd,
            CancellationToken ct)
        {
            var context = _httpContext.HttpContext!;

            // ── Read refresh token from cookie ────────
            var tokenValue = _tokenService.GetRefreshToken();

            if (string.IsNullOrEmpty(tokenValue))
                throw new UnauthorizedException(
                    "رمز التحديث غير موجود");

            var refreshToken = await _refreshTokens
                .GetActiveTokenAsync(tokenValue, ct);

            if (refreshToken is null)
                throw new UnauthorizedException(
                    "رمز التحديث غير صحيح");

            // ── Detect token theft ────────────────────
            // If token is revoked but someone tries to use it
            // → attacker stole an old token → revoke ALL user tokens
            if (refreshToken.IsRevoked)
            {
                Log.Warning(
                    "Refresh token reuse detected for user {UserId} " +
                    "from IP {Ip} — revoking all tokens",
                    refreshToken.UserId,
                    context.Connection.RemoteIpAddress);

                await _audit.LogAsync(
     new AuditEntry("RefreshTokenReuse", AuditOutcome.Denied)
     {
         CompanyId = refreshToken.CompanyId,
         UserId = refreshToken.UserId,
         Error = "RevokedTokenReused"
     });

                await _refreshTokens.RevokeAllUserTokensAsync(
                    refreshToken.UserId,
                    "suspected_theft",
                    ct);

                await _uow.SaveChangesAsync(ct);

                _tokenService.ClearTokens();

                throw new UnauthorizedException(
                    "تم اكتشاف نشاط مشبوه — يرجى تسجيل الدخول مجدداً");
            }

            if (refreshToken.IsExpired)
            {
                _tokenService.ClearTokens();
                throw new UnauthorizedException(
                    "انتهت صلاحية الجلسة — يرجى تسجيل الدخول مجدداً");
            }

            var user = refreshToken.User;

            if (!user.IsActive)
                throw new ForbiddenException(
                    "الحساب معطل، تواصل مع المسؤول");

            // ── Rotate refresh token ──────────────────
            var newRefreshToken = _jwt.GenerateRefreshToken();

            // Revoke old token
            refreshToken.IsRevoked = true;
            refreshToken.RevokedAt = DateTime.UtcNow;
            refreshToken.RevokedReason = "rotation";
            refreshToken.ReplacedByToken = newRefreshToken;

            // Create new token
            var newRefreshTokenEntity = new Domain.Entities.RefreshToken
            {
                Token = newRefreshToken,
                UserId = user.Id,
                CompanyId = user.CompanyId,
                ExpiresAt = DateTime.UtcNow.AddDays(
                    _jwtSettings.RefreshTokenExpiryDays),
                CreatedByIp = context.Connection
                    .RemoteIpAddress?.ToString() ?? "unknown",
                UserAgent = context.Request.Headers
                    .UserAgent.ToString()
            };

            _refreshTokens.Add(newRefreshTokenEntity);
            await _uow.SaveChangesAsync(ct);

            // ── Issue new access token ────────────────
            var newAccessToken = _jwt.GenerateAccessToken(user);

            
            _tokenService.SetAccessToken(newAccessToken);
            _tokenService.SetRefreshToken(newRefreshToken);
           

            return ApiResponse<LoginResponseDto>.Ok(
                new LoginResponseDto
                {
                    UserId = user.Id,
                    FullName = user.FullName,
                    Email = user.Email,
                    Role = user.Role.ToString(),
                    CompanyId = user.CompanyId
                }, "تم تجديد الجلسة بنجاح");
        }
    }
}