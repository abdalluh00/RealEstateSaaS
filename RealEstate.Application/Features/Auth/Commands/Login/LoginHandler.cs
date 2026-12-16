using MediatR;
using Microsoft.Extensions.Options;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Users;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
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
        private readonly IAuditLogger _audit;
        private readonly JwtSettings _jwtSettings;

        private const int MaxFailedAttempts = 5;
        private static readonly TimeSpan LockDuration = TimeSpan.FromMinutes(15);
        private const string InvalidCredentials = "البريد الإلكتروني أو كلمة المرور غير صحيحة";

        // hashed once, with the same cost as real passwords: "no such account" takes as long as "wrong password"
        private static readonly string DummyHash = PasswordHelper.Hash(Guid.NewGuid().ToString());

        public LoginCommandHandler(IRequestContext requestContext,
            IUserRepository users,
            ICompanyRepository companies,
            IRefreshTokenRepository refreshTokens,
            IUnitOfWork uow,
            IJwtService jwt,
             ITokenService tokenService,
             IAuditLogger audit,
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
            _audit = audit;
        }


        public async Task<ApiResponse<LoginResponseDto>> Handle(
            LoginCommand cmd,
            CancellationToken ct)
        {

            // 1. Find user by email
            var email = cmd.Email.Trim();
            var user = await _users.GetByEmailAsync(email, ct);

            // 2. Always perform one BCrypt verification
            var hash = string.IsNullOrEmpty(user?.PasswordHash)
                ? DummyHash
                : user!.PasswordHash;

            var passwordMatch = PasswordHelper.Verify(cmd.Password, hash);

            var now = DateTime.UtcNow;
            var locked = user?.LockedUntil > now;

            // 3. Handle unknown user or incorrect password
            if (user is null || !passwordMatch)
            {
                var lockedNow = user is not null &&
                                !locked &&
                                user.FailedLoginAttempts + 1 >= MaxFailedAttempts;

                if (user is not null && !locked)
                {
                    await _users.RegisterFailedLoginAsync(
                        user.Id,
                        MaxFailedAttempts,
                        now + LockDuration,
                        ct);
                }

                await _audit.LogAsync(new AuditEntry("Login", AuditOutcome.Failed)
                {
                    CompanyId = user?.CompanyId,
                    UserId = user?.Id,
                    UserRole = user?.Role.ToString(),
                    Subject = email,
                    Error = "InvalidCredentials"
                });

                if (lockedNow)
                {
                    await _audit.LogAsync(new AuditEntry("AccountLocked", AuditOutcome.Failed)
                    {
                        CompanyId = user!.CompanyId,
                        UserId = user.Id,
                        UserRole = user.Role.ToString(),
                        Subject = email
                    });
                }

                throw new UnauthorizedException(InvalidCredentials);
            }

            // 4. Correct password, but account is still locked
            if (locked)
            {
                await _audit.LogAsync(new AuditEntry("Login", AuditOutcome.Denied)
                {
                    CompanyId = user.CompanyId,
                    UserId = user.Id,
                    UserRole = user.Role.ToString(),
                    Subject = email,
                    Error = "AccountLocked"
                });

                var minutes = (int)Math.Ceiling(
                    (user.LockedUntil!.Value - now).TotalMinutes);

                throw new UnauthorizedException(
                    $"الحساب مقفل مؤقتاً بسبب محاولات دخول خاطئة كثيرة. حاول بعد {minutes} دقيقة");
            }


            // 5. Check invitation
            if (!user.IsInvitationAccepted)
                throw new UnauthorizedException("يجب قبول الدعوة أولاً");

            // 6. Check account status
            if (!user.IsActive)
                throw new ForbiddenException(
                    "الحساب معطل، تواصل مع المسؤول");

            // 7. Check company subscription
            var subscriptionValid = await _companies
                .IsSubscriptionValidAsync(user.CompanyId, ct);

            if (!subscriptionValid)
                throw new ForbiddenException(
                    "اشتراك الشركة منتهي، تواصل مع مزود الخدمة");

            // 8. Reset failed login attempts after successful validation
            user.FailedLoginAttempts = 0;
            user.LockedUntil = null;

            // 9. Generate tokens
            var accessToken = _jwt.GenerateAccessToken(user);
            var refreshToken = _jwt.GenerateRefreshToken();

            // 10. Save refresh token to database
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

            // 11. Stamp last login
            user.LastLoginAt = DateTime.UtcNow;
            _users.Update(user);

            await _uow.SaveChangesAsync(ct);

            // 12. Set HttpOnly cookies
            _tokenService.SetAccessToken(accessToken);
            _tokenService.SetRefreshToken(refreshToken);

            // Record successful login
            await _audit.LogAsync(new AuditEntry("Login", AuditOutcome.Succeeded)
            {
                CompanyId = user.CompanyId,
                UserId = user.Id,
                UserRole = user.Role.ToString(),
                Subject = email
            });

            // 13. Return user information (not the tokens)
            return ApiResponse<LoginResponseDto>.Ok(
                new LoginResponseDto
                {
                    UserId = user.Id,
                    FullName = user.FullName,
                    Email = user.Email,
                    Role = user.Role.ToString(),
                    CompanyId = user.CompanyId
                },
                "تم تسجيل الدخول بنجاح");
        }

    }
}