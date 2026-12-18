using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Extensions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Companies;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Authorization;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Companies
{
    public sealed class GetMyCompanyQueryHandler(ICompanyRepository companies, IUserRepository users)
     : IRequestHandler<GetMyCompanyQuery, ApiResponse<CompanyDto>>
    {
        public async Task<ApiResponse<CompanyDto>> Handle(GetMyCompanyQuery q, CancellationToken ct)
        {
            var c = await companies.QueryNoTracking().Where(x => x.Id == q.CompanyId)
                .Select(x => new { x.Name, x.Phone, x.SubscriptionPlan, x.SubscriptionExpiry, x.IsActive })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("الشركة", q.CompanyId);

            return ApiResponse<CompanyDto>.Ok(new CompanyDto
            {
                Name = c.Name,
                Phone = c.Phone,
                SubscriptionPlan = c.SubscriptionPlan.ToArabicString(),
                SubscriptionPlanKey = c.SubscriptionPlan.ToString(),
                SubscriptionExpiry = c.SubscriptionExpiry,
                IsActive = c.IsActive,
                ActiveUserCount = await users.CountAsync(u => u.CompanyId == q.CompanyId && u.IsActive, ct)
            });
        }
    }
}