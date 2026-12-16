using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Contracts;
using RealEstate.Application.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Contracts.Queries.GetContractDetail
{
    public sealed class GetContractDetailQueryHandler
        : IRequestHandler<GetContractDetailQuery, ApiResponse<ContractDetailDto>>
    {
        private readonly IContractRepository _contracts;
        private readonly ITenantService _tenant;

        public GetContractDetailQueryHandler(
            IContractRepository contracts,
            ITenantService tenant)
        {
            _contracts = contracts;
            _tenant = tenant;
        }

        public async Task<ApiResponse<ContractDetailDto>> Handle(
            GetContractDetailQuery query,
            CancellationToken ct)
        {
            var contract = await _contracts.GetDetailByIdAsync(
                query.Id, query.CompanyId, ct);

            if (contract is null)
                throw new NotFoundException("العقد", query.Id);

            if (_tenant.IsAgent && contract.AgentId != _tenant.UserId)
                throw new NotFoundException("العقد", query.Id);

            return ApiResponse<ContractDetailDto>.Ok(contract, "Success");
        }
    }
}