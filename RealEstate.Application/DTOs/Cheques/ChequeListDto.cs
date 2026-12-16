namespace RealEstate.Application.DTOs.Cheques
{
    public sealed record ChequeListDto
    {
        public Guid Id { get; init; }
        public Guid? PaymentId { get; init; }
        public string StatusKey { get; init; } = string.Empty;
        public string? BounceReason { get; init; }
        public string? Notes { get; init; }
        public DateTime? DepositedAt { get; init; }
        public DateTime? ClearedAt { get; init; }
        public DateTime? BouncedAt { get; init; }
        public DateTime? CancelledAt { get; init; }
        public string ChequeNumber { get; init; } = string.Empty;
        public string BankName { get; init; } = string.Empty;
        public decimal Amount { get; init; }
        public DateTime DueDate { get; init; }
        public int ChequeOrder { get; init; }

        public string Status { get; init; } = string.Empty;

        // Contract
        public Guid ContractId { get; init; }
        public string ContractNumber { get; init; } = string.Empty;
        public DateTime CreatedAt { get; init; }
    }
}