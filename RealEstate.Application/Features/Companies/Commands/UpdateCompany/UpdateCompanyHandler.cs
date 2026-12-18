using MediatR;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Companies.Commands.UpdateCompany
{
    public sealed class UpdateCompanyCommandHandler(ICompanyRepository companies, IUnitOfWork uow)
      : IRequestHandler<UpdateCompanyCommand, ApiResponse<bool>>
    {
        public async Task<ApiResponse<bool>> Handle(UpdateCompanyCommand cmd, CancellationToken ct)
        {
            var company = await companies.Query().FirstOrDefaultAsync(c => c.Id == cmd.CompanyId, ct)
                ?? throw new NotFoundException("الشركة", cmd.CompanyId);

            company.Name = cmd.Name.Trim();
            company.Phone = cmd.Phone.Trim();

            await uow.SaveChangesAsync(ct);
            return ApiResponse<bool>.Ok(true, "تم تحديث بيانات الشركة");
        }
    }
}