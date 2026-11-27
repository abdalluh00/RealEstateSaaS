using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Properties.Base;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Properties.Queries.GetPropertiesByOwner
{
    public sealed class GetPropertiesByOwnerQuery
        : IRequest<ApiResponse<PagedResult<PropertyListDto>>>, IAutoTenantRequest
    {
        public Guid CompanyId { get; private set; }
        public Guid OwnerId { get; init; }
        public int Page { get; init; } = 1;
        public int PageSize { get; init; } = 10;
        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }
}