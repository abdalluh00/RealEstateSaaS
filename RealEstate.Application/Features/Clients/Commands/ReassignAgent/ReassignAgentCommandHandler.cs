using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Clients.Commands.ReassignAgent
{
    public sealed class ReassignAgentCommandHandler
        : IRequestHandler<ReassignAgentCommand, ApiResponse<bool>>
    {
        private readonly IClientRepository _clients;
        private readonly IUnitOfWork _uow;
        private readonly IUserRepository _users;

        public ReassignAgentCommandHandler(
            IClientRepository clients,
            IUnitOfWork uow,
            IUserRepository users)
        {
            _clients = clients;
            _uow = uow;
            _users = users;
        }

        public async Task<ApiResponse<bool>> Handle(
            ReassignAgentCommand cmd,
            CancellationToken ct)
        {
            var client = await _clients.Query()
                .FirstOrDefaultAsync(x => x.Id == cmd.Id
                                       && x.CompanyId == cmd.CompanyId, ct);

            if (client is null)
                throw new NotFoundException("العميل", cmd.Id);
            if (cmd.NewAgentId.HasValue &&
    !await _users.AnyAsync(
        u => u.Id == cmd.NewAgentId.Value && u.CompanyId == cmd.CompanyId
          && u.IsActive && u.Role != UserRole.Viewer, ct))
                throw new ConflictException("الوكيل المحدد غير متاح للتعيين");

            client.AssignedAgentId = cmd.NewAgentId;

            await _uow.SaveChangesAsync(ct);

            var message = cmd.NewAgentId.HasValue
                ? "تم إعادة تعيين الوكيل بنجاح"
                : "تم إلغاء تعيين الوكيل بنجاح";

            return ApiResponse<bool>.Ok(true, message);
        }
    }
}