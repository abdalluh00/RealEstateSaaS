using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Maintenance.Commands.CreateMaintenanceRequest
{
    public sealed class CreateMaintenanceRequestCommandHandler
     : IRequestHandler<CreateMaintenanceRequestCommand, ApiResponse<Guid>>
    {
        private readonly IMaintenanceRepository _maintenance;
        private readonly IPropertyRepository _properties;
        private readonly IClientRepository _clients;
        private readonly IUserRepository _users;
        private readonly IUnitOfWork _uow;
        private readonly IMaintenanceNumberGenerator _numberGenerator;

        public CreateMaintenanceRequestCommandHandler(
            IMaintenanceRepository maintenance, IPropertyRepository properties,
            IClientRepository clients, IUserRepository users,
            IUnitOfWork uow, IMaintenanceNumberGenerator numberGenerator)
        {
            _maintenance = maintenance; _properties = properties; _clients = clients;
            _users = users; _uow = uow; _numberGenerator = numberGenerator;
        }

        public async Task<ApiResponse<Guid>> Handle(
            CreateMaintenanceRequestCommand cmd, CancellationToken ct)
        {
            if (cmd.PropertyId.HasValue &&
                !await _properties.ExistsAsync(cmd.PropertyId.Value, cmd.CompanyId, ct))
                throw new NotFoundException("العقار", cmd.PropertyId.Value);

            if (cmd.ClientId.HasValue &&
                !await _clients.ExistsInCompanyAsync(cmd.ClientId.Value, cmd.CompanyId, ct))
                throw new NotFoundException("العميل", cmd.ClientId.Value);

            // one message for "other company", "inactive" and "viewer": nothing about other companies leaks
            if (cmd.AssignedToId.HasValue &&
                !await _users.AnyAsync(
                    u => u.Id == cmd.AssignedToId.Value && u.CompanyId == cmd.CompanyId
                      && u.IsActive && u.Role != UserRole.Viewer, ct))
                throw new ConflictException("المستخدم المحدد غير متاح للإسناد");

            var request = new MaintenanceRequest
            {
                RequestNumber = await _numberGenerator.GenerateAsync(cmd.CompanyId, ct),
                Title = cmd.Title.Trim(),
                Description = string.IsNullOrWhiteSpace(cmd.Description) ? null : cmd.Description.Trim(),
                Category = cmd.Category,
                Priority = cmd.Priority,
                ContractorName = cmd.ContractorName,
                ContractorPhone = cmd.ContractorPhone,
                // same rule as the assign action: assigned means in progress
                Status = cmd.AssignedToId.HasValue
                                    ? MaintenanceStatus.InProgress : MaintenanceStatus.Open,
                PropertyId = cmd.PropertyId,
                ClientId = cmd.ClientId,
                AssignedToId = cmd.AssignedToId,
                CompanyId = cmd.CompanyId
            };

            _maintenance.Add(request);
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<Guid>.Ok(request.Id, "تم إنشاء طلب الصيانة بنجاح");
        }
    }
}