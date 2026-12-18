using Microsoft.Extensions.Configuration;
using RealEstate.Application.Common.Interfaces;
namespace RealEstate.Infrastructure.Services
{
    public sealed class FrontendLinks(IConfiguration config) : IFrontendLinks
    {
        private string Base
        {
            get
            {
                var b = config["Frontend:BaseUrl"];
                return string.IsNullOrWhiteSpace(b) ? "http://localhost:3000" : b.TrimEnd('/');
            }
        }

        public string InvitationLink(string token) => $"{Base}/accept-invitation?token={Uri.EscapeDataString(token)}";
        public string PasswordResetLink(string token) => $"{Base}/reset-password?token={Uri.EscapeDataString(token)}";
    }
}
