using MediatR;
using Microsoft.AspNetCore.Authorization;
using RealEstate.Domain.Common.Enums;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;
namespace RealEstate.Application.Features.Appointments.Commands.UpdateAppointmentStatus
{
    [Authorize(Roles = $"{Roles.Agent},{Roles.Admin},{Roles.Owner}")]
    public record UpdateAppointmentStatusCommand(
     Guid Id,
     AppointmentStatus Status,
     string? Feedback
 ) : IRequest<ApiResponse<bool>>;
}
