using MediatR;
using Microsoft.Extensions.Options;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Users;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;
using RealEstate.Shared.Helpers;
using RealEstate.Shared.Settings;

namespace RealEstate.Application.Features.Auth.Commands.Login
{
    public sealed class LoginCommandHandler
        : IRequestHandler<LoginCommand, ApiResponse<LoginResponseDto>>
    {
        private readonly IUserRepository _users;
        private readonly ICompanyRepository _companies;
        private readonly IRefreshTokenRepository _refreshTokens;
        private readonly IUnitOfWork _uow;
        private readonly IJwtService _jwt;
        private readonly ITokenService _tokenService;
        private readonly IRequestContext _requestContext;
        private readonly JwtSettings _jwtSettings;

        public LoginCommandHandler(IRequestContext requestContext,
            IUserRepository users,
            ICompanyRepository companies,
            IRefreshTokenRepository refreshTokens,
            IUnitOfWork uow,
            IJwtService jwt,
             ITokenService tokenService,
            IOptions<JwtSettings> jwtSettings)
        {
            _users = users;
            _companies = companies;
            _refreshTokens = refreshTokens;
            _uow = uow;
            _jwt = jwt;
            _tokenService = tokenService;
            _jwtSettings = jwtSettings.Value;
            _requestContext = requestContext;
        }

        public async Task<ApiResponse<LoginResponseDto>> Handle(
            LoginCommand cmd,
            CancellationToken ct)
        {
            var user = await _users.GetByEmailAsync(cmd.Email, ct);

            if (user is null ||
                !PasswordHelper.Verify(cmd.Password, user.PasswordHash))
                throw new UnauthorizedException(
                    "البريد الإلكتروني أو كلمة المرور غير صحيحة");

            if (!user.IsInvitationAccepted)
                throw new UnauthorizedException("يجب قبول الدعوة أولاً");

            if (!user.IsActive)
                throw new ForbiddenException(
                    "الحساب معطل، تواصل مع المسؤول");

            var subscriptionValid = await _companies
                .IsSubscriptionValidAsync(user.CompanyId, ct);

            if (!subscriptionValid)
                throw new ForbiddenException(
                    "اشتراك الشركة منتهي، تواصل مع مزود الخدمة");

            // ── Generate tokens ───────────────────────
            var accessToken = _jwt.GenerateAccessToken(user);
            var refreshToken = _jwt.GenerateRefreshToken();

            // ── Save refresh token to DB ──────────────
            var refreshTokenEntity = new Domain.Entities.RefreshToken
            {
                Token = refreshToken,
                UserId = user.Id,
                CompanyId = user.CompanyId,
                ExpiresAt = DateTime.UtcNow.AddDays(
         _jwtSettings.RefreshTokenExpiryDays),
                CreatedByIp = _requestContext.IpAddress,
                UserAgent = _requestContext.UserAgent
            };

            _refreshTokens.Add(refreshTokenEntity);

            // ── Stamp last login ──────────────────────
            user.LastLoginAt = DateTime.UtcNow;
            _users.Update(user);

            await _uow.SaveChangesAsync(ct);

            // ── Set HttpOnly cookies ──────────────────
            _tokenService.SetAccessToken(accessToken);
            _tokenService.SetRefreshToken(refreshToken);

            // ── Return user info — NOT the token ──────
            return ApiResponse<LoginResponseDto>.Ok(
                new LoginResponseDto
                {
                    UserId = user.Id,
                    FullName = user.FullName,
                    Email = user.Email,
                    Role = user.Role.ToString(),
                    CompanyId = user.CompanyId
                    // No Token field
                }, "تم تسجيل الدخول بنجاح");
        }
    }
}