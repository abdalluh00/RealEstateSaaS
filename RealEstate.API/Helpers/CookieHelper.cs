namespace RealEstate.API.Helpers
{
    public static class CookieHelper
    {
        private const string AccessTokenCookie = "access_token";
        private const string RefreshTokenCookie = "refresh_token";

        public static void SetAccessToken(
            HttpResponse response,
            string token,
            int expiryMinutes)
        {
            response.Cookies.Append(AccessTokenCookie, token,
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = true,
                    SameSite = SameSiteMode.Strict,
                    Expires = DateTimeOffset.UtcNow
                        .AddMinutes(expiryMinutes),
                    Path = "/"
                });
        }

        public static void SetRefreshToken(
            HttpResponse response,
            string token,
            int expiryDays)
        {
            response.Cookies.Append(RefreshTokenCookie, token,
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = true,
                    SameSite = SameSiteMode.Strict,
                    Expires = DateTimeOffset.UtcNow
                        .AddDays(expiryDays),
                    Path = "/api/auth" // refresh token only sent to auth endpoints
                });
        }

        public static void ClearTokens(HttpResponse response)
        {
            response.Cookies.Delete(AccessTokenCookie);
            response.Cookies.Delete(RefreshTokenCookie);
        }

        public static string? GetAccessToken(HttpRequest request) =>
            request.Cookies[AccessTokenCookie];

        public static string? GetRefreshToken(HttpRequest request) =>
            request.Cookies[RefreshTokenCookie];
    }
}