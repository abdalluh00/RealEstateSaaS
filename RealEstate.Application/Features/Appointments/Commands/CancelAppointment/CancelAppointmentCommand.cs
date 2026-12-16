using MediatR;
using RealEstate.Application.Common.Behaviors;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Appointments.Commands.CancelAppointment
{
    [Authorize(Roles = $"{Roles.Admin},{Roles.Owner},{Roles.Agent}")]
    public sealed class CancelAppointmentCommand
        : IRequest<ApiResponse<bool>>, IAutoTenantRequest
    {
        public Guid Id { get; init; }
        public Guid CompanyId { get; private set; }
        public string CancellationReason { get; init; } = string.Empty;
        public void SetCompanyId(Guid companyId) => CompanyId = companyId;
    }
}