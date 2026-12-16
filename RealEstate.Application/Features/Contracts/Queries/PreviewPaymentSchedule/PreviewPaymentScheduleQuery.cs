using MediatR;
using RealEstate.Application.Common.Behaviors;
using RealEstate.Application.DTOs.Contracts;
using RealEstate.Domain.Common.Enums;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Contracts.Queries.PreviewPaymentSchedule
{
    [Authorize(Roles = $"{Roles.Admin},{Roles.Owner}")]
    public sealed class PreviewPaymentScheduleQuery
        : IRequest<ApiResponse<IReadOnlyList<SchedulePreviewItemDto>>>
    {
        public decimal Amount { get; init; }
        public DateTime StartDate { get; init; }
        public DateTime EndDate { get; init; }
        public PaymentCycle PaymentCycle { get; init; }
    }
}