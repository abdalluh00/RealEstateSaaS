using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Entities;
using RealEstate.Infrastructure.Persistence;

namespace RealEstate.Infrastructure.Repositories
{
    public class RefreshTokenRepository
        : GenericRepository<RefreshToken>, IRefreshTokenRepository
    {
        public RefreshTokenRepository(AppDbContext context) : base(context) { }

        public async Task<RefreshToken?> GetActiveTokenAsync(
            string token,
            CancellationToken ct = default) =>
            await _dbSet
                .Include(x => x.User)
                .FirstOrDefaultAsync(x => x.Token == token, ct);
        // Note: no IsDeleted filter — we need to find revoked tokens too
        // to detect theft (token reuse after revocation)

        public async Task RevokeAllUserTokensAsync(
            Guid userId,
            string reason,
            CancellationToken ct = default)
        {
            var activeTokens = await _dbSet
                .Where(x => x.UserId == userId && !x.IsRevoked)
                .ToListAsync(ct);

            foreach (var token in activeTokens)
            {
                token.IsRevoked = true;
                token.RevokedAt = DateTime.UtcNow;
                token.RevokedReason = reason;
            }
        }
    }
}