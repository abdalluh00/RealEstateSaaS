using MediatR;
using RealEstate.Application.Common.Behaviors;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Cheques.Commands.ReplaceCheque
{
    [Authorize(Roles = $"{Roles.Admin},{Roles.Owner}")]
    public sealed class ReplaceChequeCommand
        : IRequest<ApiResponse<Guid>>, IAutoTenantRequest
    {
        public Guid Id { get; init; }                 // the bounced cheque
        public Guid CompanyId { get; private set; }
        public string NewChequeNumber { get; init; } = string.Empty;
        public string NewBankName { get; init; } = string.Empty;
        public DateTime NewDueDate { get; init; }
        public string? Notes { get; init; }
        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }
}