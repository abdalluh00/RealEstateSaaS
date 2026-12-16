using RealEstate.Domain.Common.Enums;

namespace RealEstate.Application.Common.Interfaces
{
    public interface IAuditLogger
    {
        // never throws: an audit failure must not break the request
        Task LogAsync(AuditEntry entry);
    }

    public sealed record AuditEntry(string Action, AuditOutcome Outcome)
    {
        public Guid? CompanyId { get; init; }
        public Guid? UserId { get; init; }
        public string? UserRole { get; init; }
        public Guid? EntityId { get; init; }
        public string? Subject { get; init; }
        public string? Error { get; init; }
    }
}