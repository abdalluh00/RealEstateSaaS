using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RealEstate.Application.Features.Auth.Commands.AcceptInvitation;
using RealEstate.Application.Features.Auth.Commands.ChangePassword;
using RealEstate.Application.Features.Auth.Commands.Login;
using RealEstate.Application.Features.Auth.Commands.Logout;
using RealEstate.Application.Features.Auth.Commands.RefreshToken;
using RealEstate.Application.Features.Auth.Commands.ResetPassword;
using RealEstate.Shared.Authorization;

namespace RealEstate.API.Controllers
{
    /// <summary>
    /// إدارة المصادقة وتسجيل الدخول
    /// </summary>
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IMediator _mediator;

        public AuthController(IMediator mediator) => _mediator = mediator;

        /// <summary>تسجيل الدخول</summary>
        [HttpPost("login")]
        [EnableRateLimiting(RateLimitPolicies.Login)]
        public async Task<IActionResult> Login(
            [FromBody] LoginCommand cmd,
            CancellationToken ct = default)
        {
            var result = await _mediator.Send(cmd, ct);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        /// <summary>تجديد الجلسة تلقائياً</summary>
        /// <remarks>
        /// يُستدعى تلقائياً من الفرونت إند عند انتهاء صلاحية Access Token.
        /// لا يحتاج أي بيانات في الطلب — يقرأ Refresh Token من الكوكي تلقائياً.
        /// </remarks>
        [HttpPost("refresh")]
        public async Task<IActionResult> Refresh(
            CancellationToken ct = default)
        {
            var result = await _mediator.Send(
                new RefreshTokenCommand(), ct);
            return result.Success ? Ok(result) : Unauthorized(result);
        }

        /// <summary>تسجيل الخروج</summary>
        [HttpPost("logout")]
        [Authorize]
        public async Task<IActionResult> Logout(
            CancellationToken ct = default)
        {
            var result = await _mediator.Send(
                new LogoutCommand(), ct);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        /// <summary>قبول دعوة الانضمام</summary>
        [HttpPost("accept-invitation")]
        [EnableRateLimiting(RateLimitPolicies.AcceptInvitation)]
        public async Task<IActionResult> AcceptInvitation(
            [FromBody] AcceptInvitationCommand cmd,
            CancellationToken ct = default)
        {
            var result = await _mediator.Send(cmd, ct);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        /// <summary>طلب إعادة تعيين كلمة المرور</summary>
        [HttpPost("reset-password")]
        [EnableRateLimiting(RateLimitPolicies.ResetPassword)]
        public async Task<IActionResult> ResetPassword(
            [FromBody] ResetPasswordCommand cmd,
            CancellationToken ct = default)
        {
            var result = await _mediator.Send(cmd, ct);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        /// <summary>تغيير كلمة المرور</summary>
        [HttpPost("change-password")]
        [EnableRateLimiting(RateLimitPolicies.ChangePassword)]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordCommand cmd,
            CancellationToken ct = default)
        {
            var result = await _mediator.Send(cmd, ct);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }
}