using MediatR;
using Microsoft.AspNetCore.Authorization;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Cheques.Commands.BounceCheque
{
    [Authorize(Roles = $"{Roles.Admin},{Roles.Owner}")]
    public sealed record BounceChequeCommand
        : IRequest<ApiResponse<Guid>> , IAutoTenantRequest
    {
        public Guid Id { get; init; }

        public string BounceReason { get; init; } = string.Empty;

        public Guid CompanyId { get; private set; }

        public void SetCompanyId(Guid companyId)
        {
            CompanyId = companyId;
        }
    }
}