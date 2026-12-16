using MediatR;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Maintenance.Commands.AssignMaintenanceRequest
{
    public sealed class AssignMaintenanceRequestCommandHandler
        : IRequestHandler<AssignMaintenanceRequestCommand, ApiResponse<bool>>
    {
        private readonly IMaintenanceRepository _maintenance;
        private readonly IUnitOfWork _uow;
        private readonly IUserRepository _users;

        public AssignMaintenanceRequestCommandHandler(
            IMaintenanceRepository maintenance,
            IUnitOfWork uow,
            IUserRepository users)
        {
            _maintenance = maintenance;
            _uow = uow;
            _users = users;
        }

        public async Task<ApiResponse<bool>> Handle(
            AssignMaintenanceRequestCommand cmd,
            CancellationToken ct)
        {
            var request = await _maintenance.GetByIdForCommandAsync(cmd.Id, cmd.CompanyId, ct)
     ?? throw new NotFoundException("طلب الصيانة", cmd.Id);

            if (request.Status is MaintenanceStatus.Done or MaintenanceStatus.Cancelled)
                throw new ConflictException("لا يمكن تعيين طلب منتهٍ أو ملغى");

            if (!await _users.AnyAsync(
                    u => u.Id == cmd.AssignedToId && u.CompanyId == cmd.CompanyId
                      && u.IsActive && u.Role != UserRole.Viewer, ct))
                throw new ConflictException("المستخدم المحدد غير متاح للإسناد");

            request.AssignedToId = cmd.AssignedToId;
            request.Status = MaintenanceStatus.InProgress;

            await _uow.SaveChangesAsync(ct);
            return ApiResponse<bool>.Ok(true, "تم تعيين الطلب بنجاح");
        }
    }
}