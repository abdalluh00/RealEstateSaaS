using Microsoft.Extensions.Options;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Settings;

namespace RealEstate.API.Services
{
    public class CookieTokenService : ITokenService
    {
        private readonly IHttpContextAccessor _http;
        private readonly JwtSettings _jwtSettings;

        private const string AccessTokenCookie = "access_token";
        private const string RefreshTokenCookie = "refresh_token";

        public CookieTokenService(
            IHttpContextAccessor http,
            IOptions<JwtSettings> jwtSettings)
        {
            _http = http;
            _jwtSettings = jwtSettings.Value;
        }

        public void SetAccessToken(string token)
        {
            _http.HttpContext!.Response.Cookies.Append(
                AccessTokenCookie,
                token,
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = true,
                    SameSite = SameSiteMode.Strict,
                    Expires = DateTimeOffset.UtcNow
                        .AddMinutes(_jwtSettings.AccessTokenExpiryMinutes),
                    Path = "/"
                });
        }

        public void SetRefreshToken(string token)
        {
            _http.HttpContext!.Response.Cookies.Append(
                RefreshTokenCookie,
                token,
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = true,
                    SameSite = SameSiteMode.Strict,
                    Expires = DateTimeOffset.UtcNow
                        .AddDays(_jwtSettings.RefreshTokenExpiryDays),
                    Path = "/api/auth"
                });
        }

        public void ClearTokens()
        {
            _http.HttpContext!.Response.Cookies.Delete(AccessTokenCookie);
            _http.HttpContext!.Response.Cookies.Delete(RefreshTokenCookie);
        }

        public string? GetRefreshToken() =>
            _http.HttpContext!.Request.Cookies[RefreshTokenCookie];
    }
}