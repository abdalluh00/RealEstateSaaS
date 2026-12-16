using MediatR;
using RealEstate.Application.Common.Behaviors;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.PropertyMedia.Commands.SetCover
{
    [Authorize(Roles = $"{Roles.Admin},{Roles.Owner}")]
    public sealed class SetCoverCommand
        : IRequest<ApiResponse<bool>>, IAutoTenantRequest
    {
        public Guid MediaId { get; init; }
        public Guid PropertyId { get; init; }
        public Guid CompanyId { get; private set; }
        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }
}