using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Owner;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Owners.Queries.GetOwnerDetail
{
    public sealed class GetOwnerDetailQueryHandler
        : IRequestHandler<GetOwnerDetailQuery, ApiResponse<OwnerDetailDto>>
    {
        private readonly IOwnerRepository _owners;
        private readonly ITenantService _tenant;
        public GetOwnerDetailQueryHandler(IOwnerRepository owners, ITenantService tenant)
        {
            _owners = owners;
            _tenant = tenant;
        }
        public async Task<ApiResponse<OwnerDetailDto>> Handle(
            GetOwnerDetailQuery query,
            CancellationToken ct)
        {
            var owner = await _owners.GetDetailByIdAsync(
                query.Id, query.CompanyId, ct);

            if (owner is null)
                throw new NotFoundException("المالك", query.Id);

            // IsOwner here means the Owner *role* (company owner), not a property owner
            if (!_tenant.IsOwner && !_tenant.IsAdmin)
                owner = owner with { NationalId = null, IBAN = null };

            return ApiResponse<OwnerDetailDto>.Ok(owner, "تم استرجاع بيانات المالك بنجاح");
        }
    }
}