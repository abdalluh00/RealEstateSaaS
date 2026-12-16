using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Appointments;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Appointments.Queries.GetPagedAppointments
{
    public sealed class GetPagedAppointmentsQueryHandler
        : IRequestHandler<GetPagedAppointmentsQuery, ApiResponse<PagedResult<AppointmentListDto>>>
    {
        private readonly IAppointmentRepository _appointments;
        private readonly ITenantService _tenant;

        public GetPagedAppointmentsQueryHandler(
            IAppointmentRepository appointments,
            ITenantService tenant)
        {
            _appointments = appointments;
            _tenant = tenant;
        }

        public async Task<ApiResponse<PagedResult<AppointmentListDto>>> Handle(
            GetPagedAppointmentsQuery query,
            CancellationToken ct)
        {
       
            var result = await _appointments.GetPagedAsync(
                companyId: query.CompanyId,
                page: query.Page,
                pageSize: query.PageSize,
                agentId: _tenant.IsAgent ? _tenant.UserId : query.AgentId,
                clientId: query.ClientId,
                propertyId: query.PropertyId,
                status: query.Status,
                from: query.From,
                to: query.To,
                ascending: query.Ascending,
                ct: ct);

              return ApiResponse<PagedResult<AppointmentListDto>>.Ok(result, "Success");
        }
    }
}