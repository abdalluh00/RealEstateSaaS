namespace RealEstate.Application.DTOs.Companies
{
    public sealed record CompanyDto
    {
        public Guid Id { get; init; }
        public string? Logo { get; init; }
        public string Address { get; init; } = string.Empty;
        public DateTime CreatedAt { get; init; }
        public string Name { get; init; } = string.Empty;
        public string? Phone { get; init; }
        public string SubscriptionPlan { get; init; } = string.Empty;       // Arabic label
        public string SubscriptionPlanKey { get; init; } = string.Empty;    // raw key
        public DateTime? SubscriptionExpiry { get; init; }
        public bool IsActive { get; init; }
        public int ActiveUserCount { get; init; }
    }
}