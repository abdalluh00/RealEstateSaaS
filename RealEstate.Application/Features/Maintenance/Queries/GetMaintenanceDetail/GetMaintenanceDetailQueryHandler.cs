using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Maintenance;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Maintenance.Queries.GetMaintenanceDetail
{
    public sealed class GetMaintenanceDetailQueryHandler
        : IRequestHandler<GetMaintenanceDetailQuery, ApiResponse<MaintenanceDetailDto>>
    {
        private readonly IMaintenanceRepository _maintenance;
        private readonly ITenantService _tenant;

        public GetMaintenanceDetailQueryHandler(IMaintenanceRepository maintenance, ITenantService tenant) {
            _maintenance = maintenance;
            _tenant = tenant;
        }
           

        public async Task<ApiResponse<MaintenanceDetailDto>> Handle(
            GetMaintenanceDetailQuery query,
            CancellationToken ct)
        {
            var result = await _maintenance.GetDetailByIdAsync(
                query.Id, query.CompanyId, _tenant.IsAgent ? _tenant.UserId : null, ct);

            if (result is null)
                throw new NotFoundException("طلب الصيانة", query.Id);

            return ApiResponse<MaintenanceDetailDto>.Ok(result);
        }
    }
}