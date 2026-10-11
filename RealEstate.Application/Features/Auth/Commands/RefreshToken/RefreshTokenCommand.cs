using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.DTOs.Users;
using RealEstate.Shared.Common;

namespace RealEstate.Application.Features.Auth.Commands.RefreshToken
{
    public sealed class RefreshTokenCommand
        : IRequest<ApiResponse<LoginResponseDto>>, IAuthRequest
    {
        // No properties — token read from cookie in handler
    }
}