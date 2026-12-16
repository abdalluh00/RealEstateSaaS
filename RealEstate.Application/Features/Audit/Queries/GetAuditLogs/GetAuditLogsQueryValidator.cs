using FluentValidation;
using System;
using System.Collections.Generic;
using System.Text;

namespace RealEstate.Application.Features.Audit.Queries.GetAuditLogs
{
    public sealed class GetAuditLogsQueryValidator : AbstractValidator<GetAuditLogsQuery>
    {
        public GetAuditLogsQueryValidator()
        {
            RuleFor(x => x.Page).GreaterThanOrEqualTo(1).WithMessage("رقم الصفحة يجب أن يكون 1 أو أكثر");
            RuleFor(x => x.PageSize).InclusiveBetween(1, 100).WithMessage("حجم الصفحة يجب أن يكون بين 1 و 100");
            RuleFor(x => x.Action).MaximumLength(100).WithMessage("نص البحث طويل جداً");
        }
    }
}
