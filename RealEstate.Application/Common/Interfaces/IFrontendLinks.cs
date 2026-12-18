
namespace RealEstate.Application.Common.Interfaces
{
    public interface IFrontendLinks
    {
        string InvitationLink(string token);
        string PasswordResetLink(string token);
    }
}
