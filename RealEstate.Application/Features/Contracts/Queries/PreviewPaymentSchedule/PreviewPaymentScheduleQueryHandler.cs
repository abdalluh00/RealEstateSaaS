using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Contracts;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Contracts.Queries.PreviewPaymentSchedule
{
    public sealed class PreviewPaymentScheduleQueryHandler
        : IRequestHandler<PreviewPaymentScheduleQuery,
            ApiResponse<IReadOnlyList<SchedulePreviewItemDto>>>
    {
        private readonly IPaymentGeneratorService _generator;

        public PreviewPaymentScheduleQueryHandler(IPaymentGeneratorService generator)
            => _generator = generator;

        public Task<ApiResponse<IReadOnlyList<SchedulePreviewItemDto>>> Handle(
            PreviewPaymentScheduleQuery q, CancellationToken ct)
        {
            // same service the create handler uses, so the preview cannot drift from what is saved
            var items = _generator
                .Generate(Guid.Empty, Guid.Empty, q.Amount, q.StartDate, q.EndDate, q.PaymentCycle)
                .Select(p => new SchedulePreviewItemDto
                {
                    PaymentNumber = p.PaymentNumber,
                    DueDate = p.DueDate,
                    Amount = p.Amount
                })
                .ToList();

            return Task.FromResult(
                ApiResponse<IReadOnlyList<SchedulePreviewItemDto>>.Ok(items));
        }
    }
}