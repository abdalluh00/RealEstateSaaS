

namespace RealEstate.Application.DTOs.Audit
{
    public sealed record AuditLogDto
    {
        public Guid Id { get; init; }
        public DateTime OccurredAt { get; init; }
        public string Action { get; init; } = string.Empty;
        public string Outcome { get; init; } = string.Empty;      // raw key: Succeeded | Denied | Failed
        public Guid? UserId { get; init; }
        public string? UserName { get; init; }
        public string? UserRole { get; init; }
        public Guid? EntityId { get; init; }
        public string? Subject { get; init; }
        public string? Error { get; init; }
        public string? IpAddress { get; init; }
        public string? UserAgent { get; init; }
    }

}
