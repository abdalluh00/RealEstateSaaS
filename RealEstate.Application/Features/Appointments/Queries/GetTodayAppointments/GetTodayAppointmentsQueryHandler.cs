using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Appointments;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Appointments.Queries.GetTodayAppointments
{
    public sealed class GetTodayAppointmentsQueryHandler
        : IRequestHandler<GetTodayAppointmentsQuery,
            ApiResponse<IReadOnlyList<AppointmentListDto>>>
    {
        private readonly IAppointmentRepository _appointments;
        private readonly ITenantService _tenant;
        public GetTodayAppointmentsQueryHandler(
            IAppointmentRepository appointments,
            ITenantService tenant)
        {
            _appointments = appointments;
            _tenant = tenant;
        }

        public async Task<ApiResponse<IReadOnlyList<AppointmentListDto>>> Handle(
            GetTodayAppointmentsQuery query,
            CancellationToken ct)
        {
            var result = await _appointments.GetTodayAsync(
                query.CompanyId, _tenant.IsAgent ? _tenant.UserId : query.AgentId, ct);

            return ApiResponse<IReadOnlyList<AppointmentListDto>>.Ok(result, "Success");
        }
    }
}