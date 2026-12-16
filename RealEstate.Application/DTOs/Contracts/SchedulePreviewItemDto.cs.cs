
namespace RealEstate.Application.DTOs.Contracts
{
    public sealed record SchedulePreviewItemDto
    {
        public int PaymentNumber { get; init; }
        public DateTime DueDate { get; init; }
        public decimal Amount { get; init; }
    }
}
