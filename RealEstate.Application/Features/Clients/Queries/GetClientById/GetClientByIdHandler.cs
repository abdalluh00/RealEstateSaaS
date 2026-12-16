using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Clients;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Clients.Queries.GetClientDetail
{
    public sealed class GetClientDetailQueryHandler
        : IRequestHandler<GetClientDetailQuery, ApiResponse<ClientDetailDto>>
    {
        private readonly IClientRepository _clients;
        private readonly ITenantService _tenant;
        public GetClientDetailQueryHandler(IClientRepository clients, ITenantService tenant)
        {
            _clients = clients;
            _tenant = tenant;
        }

        public async Task<ApiResponse<ClientDetailDto>> Handle(
            GetClientDetailQuery query,
            CancellationToken ct)
        {
            var client = await _clients.GetDetailByIdAsync(
                query.Id, query.CompanyId, ct);

            if (client is null)
                throw new NotFoundException("العميل", query.Id);
            if (_tenant.IsAgent && client.AssignedAgentId != _tenant.UserId)
                throw new NotFoundException("العميل", query.Id);   // not "forbidden": don't confirm it exists

            return ApiResponse<ClientDetailDto>.Ok(client);
        }
    }
}