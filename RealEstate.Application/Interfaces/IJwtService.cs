using RealEstate.Domain.Entities;

namespace RealEstate.Domain.Interfaces
{
    public interface IJwtService
    {
        string GenerateAccessToken(User user);
        string GenerateRefreshToken();
    }
}