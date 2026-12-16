using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Maintenance;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Maintenance.Queries.GetPagedMaintenanceRequests
{
    public sealed class GetPagedMaintenanceRequestsQueryHandler
        : IRequestHandler<GetPagedMaintenanceRequestsQuery,
            ApiResponse<PagedResult<MaintenanceListDto>>>
    {
        private readonly IMaintenanceRepository _maintenance;
        private readonly ITenantService _tenant;
        public GetPagedMaintenanceRequestsQueryHandler(IMaintenanceRepository maintenance, ITenantService tenant)
        {
            _maintenance = maintenance;
            _tenant = tenant;
        }

        public async Task<ApiResponse<PagedResult<MaintenanceListDto>>> Handle(
            GetPagedMaintenanceRequestsQuery query,
            CancellationToken ct)
        {
            var result = await _maintenance.GetPagedAsync(
                companyId: query.CompanyId,
                page: query.Page,
                pageSize: query.PageSize,
                status: query.Status,
                category: query.Category,
                priority: query.Priority,
                propertyId: query.PropertyId,
                assignedToId: query.AssignedToId,
                dateFrom: query.DateFrom,
                dateTo: query.DateTo,
                clientsOfAgent: _tenant.IsAgent ? _tenant.UserId : null,
                ct: ct);

            return ApiResponse<PagedResult<MaintenanceListDto>>.Ok(result);
        }
    }
}