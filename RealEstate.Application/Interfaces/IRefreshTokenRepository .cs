using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;

namespace RealEstate.Application.Interfaces
{
    public interface IRefreshTokenRepository : IGenericRepository<RefreshToken>
    {
        Task<RefreshToken?> GetActiveTokenAsync(
            string token,
            CancellationToken ct = default);

        Task RevokeAllUserTokensAsync(
            Guid userId,
            string reason,
            CancellationToken ct = default);
    }
}