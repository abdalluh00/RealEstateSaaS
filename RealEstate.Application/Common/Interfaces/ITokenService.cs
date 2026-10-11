namespace RealEstate.Application.Common.Interfaces
{
    public interface ITokenService
    {
        // ── Write ─────────────────────────────────────
        void SetAccessToken(string token);
        void SetRefreshToken(string token);
        void ClearTokens();

        // ── Read ──────────────────────────────────────
        string? GetRefreshToken();
    }
}