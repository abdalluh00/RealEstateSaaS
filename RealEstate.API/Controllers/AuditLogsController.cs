using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Features.Audit.Queries.GetAuditLogs;
using RealEstate.Domain.Common.Enums;
using RealEstate.Shared.Authorization;

namespace RealEstate.API.Controllers
{
    [ApiController]
    [Route("api/audit-logs")]
    [Authorize(Policy = Policies.OwnerOnly)]
    public class AuditLogsController(IMediator mediator) : ControllerBase
    {
        /// <summary>سجل النشاط — لمالك الحساب فقط</summary>
        [HttpGet]
        public async Task<IActionResult> GetPaged(
            [FromQuery] int page = 1, [FromQuery] int pageSize = 20,
            [FromQuery] Guid? userId = null, [FromQuery] string? action = null,
            [FromQuery] AuditOutcome? outcome = null,
            [FromQuery] DateTime? from = null, [FromQuery] DateTime? to = null,
            CancellationToken ct = default)
        {
            var result = await mediator.Send(new GetAuditLogsQuery
            {
                Page = page,
                PageSize = pageSize,
                UserId = userId,
                Action = action,
                Outcome = outcome,
                From = from,
                To = to
            }, ct);

            return result.Success ? Ok(result) : BadRequest(result);
        }
    }
}
