
using MediatR;
using RealEstate.Application.DTOs.Properties;
using RealEstate.Application.DTOs.Properties.Base;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Properties.Queries.GetDashboardStats
{
    public sealed class GetDashboardStatsQueryHandler
        : IRequestHandler<GetDashboardStatsQuery, ApiResponse<PropertyDashboardDto>>
    {
        private readonly IPropertyRepository _propertyRepo;

        public GetDashboardStatsQueryHandler(IPropertyRepository propertyRepo)
            => _propertyRepo = propertyRepo;

        public async Task<ApiResponse<PropertyDashboardDto>> Handle(
            GetDashboardStatsQuery query,
            CancellationToken ct)
        {
            // Execute database operations sequentially
            var stats = await _propertyRepo.GetDashboardStatsAsync(
                query.CompanyId,
                query.FeaturedLimit,
                ct);

            var featured = await _propertyRepo.GetFeaturedAsync(
                query.CompanyId,
                query.FeaturedLimit,
                ct);

            var dto = new PropertyDashboardDto
            {
                TotalProperties = stats.TotalProperties,
                Available = stats.Available,
                Rented = stats.Rented,
                Sold = stats.Sold,
                Reserved = stats.Reserved,
                Featured = stats.Featured,
                Published = stats.Published,

                TopFeatured = featured
                    .Select(x => new PropertyListDto
                    {
                        Id = x.Id,
                        PropertyCode = x.PropertyCode,
                        Title = x.Title,
                        Purpose = x.Purpose,
                        Status = x.Status,
                        Price = x.Price,
                        Area = x.Area,
                        City = x.City,
                        District = x.District,
                        IsFeatured = x.IsFeatured,
                        CreatedAt = x.CreatedAt
                    })
                    .ToList()
            };

            return ApiResponse<PropertyDashboardDto>.Ok(dto);
        }
    }
}
