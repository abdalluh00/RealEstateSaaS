
// Common/Interfaces/IFileAccessService.cs
namespace RealEstate.Application.Common.Interfaces
{
    public interface IFileAccessService
    {
        Task<bool> CanReadAsync(
            string relativePath, Guid companyId, bool isViewer, CancellationToken ct);
    }
}