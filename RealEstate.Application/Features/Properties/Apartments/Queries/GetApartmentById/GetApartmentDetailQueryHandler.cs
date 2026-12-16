using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Properties.Apartment;
using RealEstate.Application.Features.Properties.Apartments.Queries.GetApartmentById;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Apartments.Queries.GetApartmentDetail
{
    public sealed class GetApartmentDetailQueryHandler
        : IRequestHandler<GetApartmentDetailQuery, ApiResponse<ApartmentDetailDto>>
    {
        private readonly IApartmentRepository _apartments;
        private readonly ITenantService _tenant;
        public GetApartmentDetailQueryHandler(IApartmentRepository apartments, ITenantService tenant)
          {  _apartments = apartments;
            _tenant = tenant; }

        public async Task<ApiResponse<ApartmentDetailDto>> Handle(
            GetApartmentDetailQuery query,
            CancellationToken ct)
        {
            var apartment = await _apartments.GetDetailByIdAsync(
                query.Id, query.CompanyId, ct);

            if (apartment is null)
                throw new NotFoundException("الشقة", query.Id);

            if (_tenant.Role == "Viewer")
                apartment = apartment with
                {
                    OwnerId = null,
                    OwnerName = null,
                    OwnerPhone = null,
                    Documents = []
                };

            return ApiResponse<ApartmentDetailDto>.Ok(apartment);
        }
    }
}