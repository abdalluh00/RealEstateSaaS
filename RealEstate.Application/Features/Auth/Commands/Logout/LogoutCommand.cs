using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Auth.Commands.Logout
{
    public sealed class LogoutCommand
        : IRequest<ApiResponse<bool>>, IAuthRequest
    { }
}