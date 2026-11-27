using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Properties;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Properties.Queries.GetDashboardStats
{
    public sealed class GetDashboardStatsQuery
        : IRequest<ApiResponse<PropertyDashboardDto>>, IAutoTenantRequest
    {
        public Guid CompanyId { get; private set; }

        // How many featured properties to show in the dashboard widget
        public int FeaturedLimit { get; init; } = 6;

        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }
}