using MediatR;
using Microsoft.AspNetCore.Authorization;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;
namespace RealEstate.Application.Features.Properties.Apartments.Commands.DeleteApartment
{
    [Authorize(Roles = $"{Roles.Admin},{Roles.Owner}")]
    public sealed class DeleteApartmentCommand
         : IRequest<ApiResponse<bool>>, IAutoTenantRequest
    {
        public Guid Id { get; init; }
        public Guid CompanyId { get; private set; }

        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }
}
