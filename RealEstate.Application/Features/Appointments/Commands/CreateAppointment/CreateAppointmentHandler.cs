using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Appointments.Commands.CreateAppointment
{
    public sealed class CreateAppointmentCommandHandler
     : IRequestHandler<CreateAppointmentCommand, ApiResponse<Guid>>
    {
        private readonly IAppointmentRepository _appointments;
        private readonly IPropertyRepository _properties;
        private readonly IClientRepository _clients;
        private readonly IUserRepository _users;
        private readonly ITenantService _tenant;
        private readonly IUnitOfWork _uow;

        public CreateAppointmentCommandHandler(
            IAppointmentRepository appointments,
            IPropertyRepository properties,
            IClientRepository clients,
            IUserRepository users,
            ITenantService tenant,
            IUnitOfWork uow)
        {
            _appointments = appointments;
            _properties = properties;
            _clients = clients;
            _users = users;
            _tenant = tenant;
            _uow = uow;
        }

        public async Task<ApiResponse<Guid>> Handle(
            CreateAppointmentCommand cmd, CancellationToken ct)
        {
            // agents book for themselves only; the UI hides the picker, this enforces it
            if (_tenant.IsAgent && cmd.AgentId != _tenant.UserId)
                throw new ForbiddenException("لا يمكنك حجز موعد باسم وكيل آخر");

            // property must belong to this company AND be available
            if (!await _properties.ExistsAsync(cmd.PropertyId, cmd.CompanyId, ct))
                throw new NotFoundException("العقار", cmd.PropertyId);

            var available = await _properties.AnyAsync(
                p => p.Id == cmd.PropertyId
                  && p.CompanyId == cmd.CompanyId
                  && p.PropertyStatus == PropertyStatus.Available, ct);
            if (!available)
                throw new ConflictException("العقار غير متاح للحجز");

            var clientOk = _tenant.IsAgent
    ? await _clients.AnyAsync(
          c => c.Id == cmd.ClientId && c.CompanyId == cmd.CompanyId
            && c.AssignedAgentId == _tenant.UserId, ct)
    : await _clients.ExistsInCompanyAsync(cmd.ClientId, cmd.CompanyId, ct);
            if (!clientOk) throw new NotFoundException("العميل", cmd.ClientId);

            if (!await _users.AnyAsync(
                    u => u.Id == cmd.AgentId && u.CompanyId == cmd.CompanyId && u.IsActive, ct))
                throw new NotFoundException("الوكيل", cmd.AgentId);

            var hasConflict = await _appointments.HasConflictAsync(
                agentId: cmd.AgentId,
                scheduledAt: cmd.ScheduledAt,
                durationMinutes: cmd.DurationMinutes,
                ct: ct);
            if (hasConflict)
                throw new ConflictException("الوكيل لديه موعد آخر في نفس الوقت");

            var appointment = new Appointment
            {
                PropertyId = cmd.PropertyId,
                ClientId = cmd.ClientId,
                AgentId = cmd.AgentId,
                CompanyId = cmd.CompanyId,
                ScheduledAt = cmd.ScheduledAt,
                DurationMinutes = cmd.DurationMinutes,
                Notes = cmd.Notes,
                Status = AppointmentStatus.Pending
            };

            _appointments.Add(appointment);
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<Guid>.Ok(appointment.Id, "تم إنشاء الموعد بنجاح");
        }
    }
}