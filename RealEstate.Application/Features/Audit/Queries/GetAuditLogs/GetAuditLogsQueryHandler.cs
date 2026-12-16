using MediatR;
using RealEstate.Application.DTOs.Audit;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Audit.Queries.GetAuditLogs
{
    public sealed class GetAuditLogsQueryHandler(IAuditLogRepository logs)
     : IRequestHandler<GetAuditLogsQuery, ApiResponse<PagedResult<AuditLogDto>>>
    {
        public async Task<ApiResponse<PagedResult<AuditLogDto>>> Handle(
            GetAuditLogsQuery q, CancellationToken ct) =>
            ApiResponse<PagedResult<AuditLogDto>>.Ok(await logs.GetPagedAsync(
                q.CompanyId, q.UserId, q.Action, q.Outcome, q.From, q.To, q.Page, q.PageSize, ct));
    }
}
