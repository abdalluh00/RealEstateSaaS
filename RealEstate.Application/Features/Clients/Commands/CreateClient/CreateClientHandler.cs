
using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Clients.Commands.CreateClient
{
    public sealed class CreateClientCommandHandler
        : IRequestHandler<CreateClientCommand, ApiResponse<Guid>>
    {
        private readonly IClientRepository _clients;
        private readonly IUnitOfWork _uow;
        private readonly IUserRepository _users;
        private readonly ITenantService _tenant;

        public CreateClientCommandHandler(
            IClientRepository clients,
            IUnitOfWork uow,
            IUserRepository users,
            ITenantService tenant)
        {
            _clients = clients;
            _uow = uow;
            _users = users;
            _tenant = tenant;
        }

        public async Task<ApiResponse<Guid>> Handle(
            CreateClientCommand cmd,
            CancellationToken ct)
        {
            // Agents can only assign clients to themselves.
            var agentId = _tenant.IsAgent
                ? _tenant.UserId
                : cmd.AssignedAgentId;

            // Ensure the assigned agent belongs to this company
            // and is active and not a Viewer.
            if (agentId.HasValue &&
                !await _users.AnyAsync(
                    u => u.Id == agentId.Value
                      && u.CompanyId == cmd.CompanyId
                      && u.IsActive
                      && u.Role != UserRole.Viewer,
                    ct))
            {
                throw new ConflictException("الوكيل المحدد غير متاح للتعيين");
            }

            var phoneExists = await _clients.PhoneExistsAsync(
                cmd.Phone, cmd.CompanyId, ct);

            if (phoneExists)
                throw new ConflictException("رقم الجوال مستخدم بالفعل");

            var client = new Client
            {
                FullName = cmd.FullName,
                Phone = cmd.Phone,
                Email = cmd.Email,
                NationalId = cmd.NationalId,
                Nationality = cmd.Nationality,
                Source = cmd.Source ?? LeadSource.Other,
                AssignedAgentId = agentId,
                Notes = cmd.Notes,
                CompanyId = cmd.CompanyId,
                LeadStatus = LeadStatus.Lead,
                IsActive = true
            };

            _clients.Add(client);
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<Guid>.Ok(client.Id, "تم إضافة العميل بنجاح");
        }
    }
}
