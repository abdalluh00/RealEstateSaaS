using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities
{
    public class RefreshToken : BaseEntity
    {
        public string Token { get; set; } = string.Empty;
        // 64-byte cryptographically random string

        public DateTime ExpiresAt { get; set; }
        public bool IsRevoked { get; set; } = false;
        public DateTime? RevokedAt { get; set; }
        public string? RevokedReason { get; set; }
        // "logout", "rotation", "suspected_theft"

        public string? ReplacedByToken { get; set; }
        // tracks rotation chain

        // ── Device Info ───────────────────────────────
        public string CreatedByIp { get; set; } = string.Empty;
        public string UserAgent { get; set; } = string.Empty;

        // ── Relations ─────────────────────────────────
        public Guid UserId { get; set; }
        public User User { get; set; } = null!;
        public Guid CompanyId { get; set; }

        // ── Helpers ───────────────────────────────────
        public bool IsExpired => DateTime.UtcNow >= ExpiresAt;
        public bool IsActive => !IsRevoked && !IsExpired;
    }
}