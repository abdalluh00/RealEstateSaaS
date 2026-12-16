using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Infrastructure.Persistence;

namespace RealEstate.Infrastructure.Services
{
    public sealed class FileAccessService : IFileAccessService
    {
        private readonly AppDbContext _context;
        public FileAccessService(AppDbContext context) => _context = context;

        public async Task<bool> CanReadAsync(
            string relativePath, Guid companyId, bool isViewer, CancellationToken ct)
        {
            var parts = relativePath.Split('/', StringSplitOptions.RemoveEmptyEntries);

            if (parts.Any(p => p is "." or ".." || p.Contains('\\') || p.Contains(':')))
                return false;

            // properties/{id}/media|documents/{file}   or   maintenance/{id}/{file}
            if (parts.Length < 3 || !Guid.TryParse(parts[1], out var entityId))
                return false;

            switch (parts[0])
            {
                case "properties":
                    if (parts.Length < 4) return false;
                    if (parts[2] != "media" && parts[2] != "documents") return false;
                    if (parts[2] == "documents" && isViewer) return false;
                    return await _context.Properties
                        .AnyAsync(p => p.Id == entityId && p.CompanyId == companyId, ct);

                case "maintenance":
                    if (isViewer) return false;
                    return await _context.MaintenanceRequests
                        .AnyAsync(m => m.Id == entityId && m.CompanyId == companyId, ct);

                default:
                    return false;
            }
        }
    }
}