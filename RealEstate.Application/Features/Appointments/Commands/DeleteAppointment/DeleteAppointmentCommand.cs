using MediatR;
using Microsoft.AspNetCore.Authorization;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;
namespace RealEstate.Application.Features.Appointments.Commands.DeleteAppointment
{
    [Authorize(Roles = $"{Roles.Agent},{Roles.Admin},{Roles.Owner}")]
    public record DeleteAppointmentCommand(Guid Id) : IRequest<ApiResponse<bool>>;

}
