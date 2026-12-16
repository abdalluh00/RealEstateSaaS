using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Common.Services
{
    // Owner, agent and parent must belong to the caller's company.
    // Without this, a crafted request can link a property to another company's data.
    public sealed class PropertyReferenceChecker
    {
        private readonly IOwnerRepository _owners;
        private readonly IUserRepository _users;
        private readonly IPropertyRepository _properties;

        public PropertyReferenceChecker(
            IOwnerRepository owners, IUserRepository users, IPropertyRepository properties)
        {
            _owners = owners; _users = users; _properties = properties;
        }

        public async Task EnsureValidAsync(
            Guid? ownerId, Guid? agentId, Guid companyId,
            CancellationToken ct, Guid? parentPropertyId = null)
        {
            if (ownerId.HasValue &&
                !await _owners.ExistsInCompanyAsync(ownerId.Value, companyId, ct))
                throw new NotFoundException("المالك", ownerId.Value);

            // company membership only: an update that carries a since-deactivated agent
            // through unchanged should not fail
            if (agentId.HasValue &&
                !await _users.AnyAsync(u => u.Id == agentId.Value && u.CompanyId == companyId, ct))
                throw new NotFoundException("الوكيل", agentId.Value);

            if (parentPropertyId.HasValue &&
                !await _properties.ExistsAsync(parentPropertyId.Value, companyId, ct))
                throw new NotFoundException("العقار الأب", parentPropertyId.Value);
        }
    }
}