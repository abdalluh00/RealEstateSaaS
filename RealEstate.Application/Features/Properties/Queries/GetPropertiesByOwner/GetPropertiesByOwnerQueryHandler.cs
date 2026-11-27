using MediatR;
using RealEstate.Application.DTOs.Properties.Base;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Properties.Queries.GetPropertiesByOwner
{
    public sealed class GetPropertiesByOwnerQueryHandler
        : IRequestHandler<GetPropertiesByOwnerQuery,
            ApiResponse<PagedResult<PropertyListDto>>>
    {
        private readonly IPropertyRepository _properties;

        public GetPropertiesByOwnerQueryHandler(IPropertyRepository properties)
            => _properties = properties;

        public async Task<ApiResponse<PagedResult<PropertyListDto>>> Handle(
            GetPropertiesByOwnerQuery query, CancellationToken ct)
        {
            var result = await _properties.GetByOwnerAsync(
                query.OwnerId, query.CompanyId, query.Page, query.PageSize, ct);

            return ApiResponse<PagedResult<PropertyListDto>>.Ok(result);
        }
    }
}