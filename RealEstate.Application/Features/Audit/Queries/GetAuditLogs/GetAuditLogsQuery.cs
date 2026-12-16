using MediatR;
using Microsoft.AspNetCore.Authorization;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Audit;
using RealEstate.Domain.Common.Enums;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Audit.Queries.GetAuditLogs
{
    [Authorize(Roles = Roles.Owner)]
    public sealed class GetAuditLogsQuery
     : IRequest<ApiResponse<PagedResult<AuditLogDto>>>, IAutoTenantRequest
    {
        public Guid CompanyId { get; private set; }
        public int Page { get; init; } = 1;
        public int PageSize { get; init; } = 20;
        public Guid? UserId { get; init; }
        public string? Action { get; init; }
        public AuditOutcome? Outcome { get; init; }
        public DateTime? From { get; init; }
        public DateTime? To { get; init; }
        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }

}
