using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.Infrastructure.Services
{
    public class LocalFileStorageService : IFileStorageService
    {
        private const string UrlPrefix = "/api/files/";
        private readonly string _root;

        public LocalFileStorageService(IWebHostEnvironment env, IConfiguration config)
        {
            var configured = config["Storage:RootPath"];   // production: a persistent volume
            _root = Path.GetFullPath(string.IsNullOrWhiteSpace(configured)
                ? Path.Combine(env.ContentRootPath, "storage")
                : configured);
        }

        public async Task<string> SaveAsync(
            Stream fileStream, string fileName, string folder, CancellationToken ct = default)
        {
            var dir = ResolveInsideRoot(folder)
                ?? throw new InvalidOperationException("مسار التخزين غير صالح");
            Directory.CreateDirectory(dir);

            // only the extension of the client's name is kept
            var uniqueName = $"{Guid.NewGuid():N}{Path.GetExtension(fileName).ToLowerInvariant()}";

            await using var fs = new FileStream(
                Path.Combine(dir, uniqueName), FileMode.CreateNew);
            await fileStream.CopyToAsync(fs, ct);

            return $"{UrlPrefix}{folder.Trim('/', '\\').Replace('\\', '/')}/{uniqueName}";
        }

        public Task DeleteAsync(string fileUrl, CancellationToken ct = default)
        {
            var path = ResolveFromUrl(fileUrl);
            if (path is not null && File.Exists(path)) File.Delete(path);
            return Task.CompletedTask;
        }

        public Stream? OpenRead(string pathOrUrl)
        {
            var path = ResolveFromUrl(pathOrUrl);
            return path is not null && File.Exists(path)
                ? new FileStream(path, FileMode.Open, FileAccess.Read,
                                 FileShare.Read, 4096, useAsync: true)
                : null;
        }

        private string? ResolveFromUrl(string value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            var relative = value.StartsWith(UrlPrefix, StringComparison.OrdinalIgnoreCase)
                ? value[UrlPrefix.Length..] : value;
            return ResolveInsideRoot(relative);
        }

        // the resolved path must stay inside the storage root, whatever the input
        private string? ResolveInsideRoot(string relative)
        {
            var full = Path.GetFullPath(
                Path.Combine(_root, relative.TrimStart('/', '\\')));
            return full.StartsWith(_root + Path.DirectorySeparatorChar,
                                   StringComparison.OrdinalIgnoreCase) ? full : null;
        }
    }
}