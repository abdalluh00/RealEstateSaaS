using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;


namespace RealEstate.Application.Features.Users.Commands.ResendInvitation
{
    public sealed class ResendInvitationCommandHandler(
     IUserRepository users, IUnitOfWork uow, ITenantService tenant, InvitationDelivery delivery)
     : IRequestHandler<ResendInvitationCommand, ApiResponse<InviteResultDto>>
    {
        public async Task<ApiResponse<InviteResultDto>> Handle(ResendInvitationCommand cmd, CancellationToken ct)
        {
            var user = await users.Query().FirstOrDefaultAsync(
                    u => u.Id == cmd.Id && u.CompanyId == cmd.CompanyId, ct)
                ?? throw new NotFoundException("المستخدم", cmd.Id);

            if (!UserHierarchy.CanManage(tenant.Role, user.Role))
                throw new ForbiddenException("لا تملك صلاحية إدارة هذا المستخدم");
            if (user.IsInvitationAccepted)
                throw new ConflictException("تم قبول هذه الدعوة بالفعل");
            if (!user.IsActive)
                throw new ConflictException("الحساب معطل. أعد تفعيله أولاً");

            delivery.Issue(user);
            await uow.SaveChangesAsync(ct);

            return ApiResponse<InviteResultDto>.Ok(await delivery.DeliverAsync(user), "تم إنشاء دعوة جديدة");
        }
    }
}
