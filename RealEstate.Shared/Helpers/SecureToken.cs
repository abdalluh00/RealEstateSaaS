
using System.Security.Cryptography;


namespace RealEstate.Shared.Helpers
{
    public static class SecureToken
    {
        // 256 bits from the OS random generator, URL-safe, no padding
        public static string New() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');
    }
}
