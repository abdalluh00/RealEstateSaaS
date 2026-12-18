using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RealEstate.Application.Features.Users.Commands.DeactivateUser;
using RealEstate.Application.Features.Users.Commands.InviteUser;
using RealEstate.Application.Features.Users.Commands.ResendInvitation;
using RealEstate.Application.Features.Users.Commands.UnlockUser;
using RealEstate.Application.Features.Users.Commands.UpdateUser;
using RealEstate.Application.Features.Users.Queries.GetPagedUsers;
using RealEstate.Domain.Common.Enums;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;

namespace RealEstate.API.Controllers
{
    /// <summary>
    /// إدارة المستخدمين
    /// </summary>
    [ApiController]
    [Route("api/users")]
    [Authorize(Policy = Policies.AdminAndUp)]
    [EnableRateLimiting(RateLimitPolicies.General)]
    public class UserController : ControllerBase
    {
        private readonly IMediator _mediator;

        public UserController(IMediator mediator) => _mediator = mediator;

        /// <summary>
        /// الحصول على قائمة المستخدمين مع الترقيم والتصفية.
        /// </summary>
        [HttpGet]
        [ProducesResponseType(typeof(ApiResponse<object>), 200)]
        [ProducesResponseType(typeof(ApiResponse<object>), 400)]
        public async Task<IActionResult> GetPaged(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] UserRole? role = null,
            [FromQuery] bool? isActive = null,
            [FromQuery] string? search = null,

            CancellationToken ct = default)
        {
            var result = await _mediator.Send(new GetPagedUsersQuery
            {
                Page = page,
                PageSize = pageSize,
                Role = role,
                IsActive = isActive,
                Search = search
            }, ct);

            return result.Success ? Ok(result) : BadRequest(result);
        }

        /// <summary>
        /// إرسال دعوة لإنشاء مستخدم جديد.
        /// </summary>
        [HttpPost("invite")]
        [ProducesResponseType(typeof(ApiResponse<object>), 200)]
        [ProducesResponseType(typeof(ApiResponse<object>), 400)]
        public async Task<IActionResult> Invite([FromBody] InviteUserCommand cmd, CancellationToken ct = default)
        { var r = await _mediator.Send(cmd, ct); return r.Success ? Ok(r) : BadRequest(r); }


        /// <summary>
        /// تحديث بيانات مستخدم محدد.
        /// </summary>
        [HttpPut("{id:guid}")]
        [ProducesResponseType(typeof(ApiResponse<object>), 200)]
        [ProducesResponseType(typeof(ApiResponse<object>), 400)]
        public async Task<IActionResult> Update(Guid id, [FromBody] UpdateUserCommand cmd, CancellationToken ct = default)
        {
            if (cmd.Id != id) return BadRequest(ApiResponse<object>.Fail("معرف المستخدم غير متطابق"));
            var r = await _mediator.Send(cmd, ct); return r.Success ? Ok(r) : BadRequest(r);
        }


       

        [HttpPost("{id:guid}/resend-invitation")]
        public async Task<IActionResult> ResendInvitation(Guid id, CancellationToken ct = default)
        { var r = await _mediator.Send(new ResendInvitationCommand { Id = id }, ct); return r.Success ? Ok(r) : BadRequest(r); }

        /// <summary>
        /// إلغاء تفعيل مستخدم محدد.
        /// </summary>
        [HttpPatch("{id:guid}/active")]
        [ProducesResponseType(typeof(ApiResponse<object>), 200)]
        [ProducesResponseType(typeof(ApiResponse<object>), 400)]
        public async Task<IActionResult> SetActive(Guid id, [FromBody] SetUserActiveCommand cmd, CancellationToken ct = default)
        {
            if (cmd.Id != id) return BadRequest(ApiResponse<object>.Fail("معرف المستخدم غير متطابق"));
            var r = await _mediator.Send(cmd, ct); return r.Success ? Ok(r) : BadRequest(r);
        }

        [HttpPatch("{id:guid}/unlock")]
        public async Task<IActionResult> Unlock(Guid id, CancellationToken ct = default)
        { var r = await _mediator.Send(new UnlockUserCommand { Id = id }, ct); return r.Success ? Ok(r) : BadRequest(r); }
    }
}