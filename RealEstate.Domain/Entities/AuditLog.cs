using RealEstate.Domain.Common.Enums;


namespace RealEstate.Domain.Entities
{
    // Deliberately not a BaseEntity: append-only, no soft delete, no update path.
    public class AuditLog
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public DateTime OccurredAt { get; set; } = DateTime.UtcNow;
        public Guid? CompanyId { get; set; }
        public Guid? UserId { get; set; }
        public string? UserRole { get; set; }
        public string Action { get; set; } = string.Empty;     // "CancelContract", "Login", ...
        public AuditOutcome Outcome { get; set; }
        public Guid? EntityId { get; set; }                    // the record it happened to
        public string? Subject { get; set; }                   // login: the email typed; denied: "POST /path"
        public string? Error { get; set; }                     // exception type only, never the message
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
    }
}
