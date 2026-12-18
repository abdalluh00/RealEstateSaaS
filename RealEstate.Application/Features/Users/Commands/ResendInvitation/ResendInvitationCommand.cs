using MediatR;
using Microsoft.AspNetCore.Authorization;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;


namespace RealEstate.Application.Features.Users.Commands.ResendInvitation
{
    [Authorize(Roles = $"{Roles.Admin},{Roles.Owner}")]
    public sealed class ResendInvitationCommand : IRequest<ApiResponse<InviteResultDto>>, IAutoTenantRequest
    {
        public Guid Id { get; init; }
        public Guid CompanyId { get; private set; }
        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }
}
