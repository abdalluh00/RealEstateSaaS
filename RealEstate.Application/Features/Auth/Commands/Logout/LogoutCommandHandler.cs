using MediatR;
using Microsoft.AspNetCore.Http;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Auth.Commands.Logout
{
    public sealed class LogoutCommandHandler
        : IRequestHandler<LogoutCommand, ApiResponse<bool>>
    {
        private readonly IRefreshTokenRepository _refreshTokens;
        private readonly IUnitOfWork _uow;
        private readonly IHttpContextAccessor _httpContext;
        private readonly ITokenService _tokenService;
        public LogoutCommandHandler(ITokenService tokenService,
            IRefreshTokenRepository refreshTokens,
            IUnitOfWork uow,
            IHttpContextAccessor httpContext)
        {
            _refreshTokens = refreshTokens;
            _uow = uow;
            _httpContext = httpContext;
            _tokenService = tokenService;

        }

        public async Task<ApiResponse<bool>> Handle(
            LogoutCommand cmd,
            CancellationToken ct)
        {
            var context = _httpContext.HttpContext!;

            var tokenValue = _tokenService.GetRefreshToken();

            if (!string.IsNullOrEmpty(tokenValue))
            {
                var refreshToken = await _refreshTokens
                    .GetActiveTokenAsync(tokenValue, ct);

                if (refreshToken is not null && !refreshToken.IsRevoked)
                {
                    refreshToken.IsRevoked = true;
                    refreshToken.RevokedAt = DateTime.UtcNow;
                    refreshToken.RevokedReason = "logout";
                    await _uow.SaveChangesAsync(ct);
                }
            }

            // ── Clear both cookies ────────────────────
            _tokenService.ClearTokens();

            return ApiResponse<bool>.Ok(true, "تم تسجيل الخروج بنجاح");
        }
    }
}