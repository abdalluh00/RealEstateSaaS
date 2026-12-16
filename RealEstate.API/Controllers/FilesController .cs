using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.API.Controllers
{
    [ApiController]
    [Route("api/files")]
    [Authorize]
    public class FilesController : ControllerBase
    {
        private static readonly FileExtensionContentTypeProvider ContentTypes = new();

        private readonly IFileStorageService _storage;
        private readonly IFileAccessService _access;
        private readonly ITenantService _tenant;

        public FilesController(
            IFileStorageService storage, IFileAccessService access, ITenantService tenant)
        {
            _storage = storage; _access = access; _tenant = tenant;
        }

        [HttpGet("{**path}")]
        public async Task<IActionResult> Get(string path, CancellationToken ct)
        {
            // one answer for "someone else's file" and "no such file"
            if (!await _access.CanReadAsync(
                    path, _tenant.CompanyId, _tenant.Role == "Viewer", ct))
                return NotFound();

            var stream = _storage.OpenRead(path);
            if (stream is null) return NotFound();

            if (!ContentTypes.TryGetContentType(path, out var contentType))
                contentType = "application/octet-stream";

            // names are random GUIDs, so the content never changes under a URL
            Response.Headers.CacheControl = "private, max-age=3600";
            Response.Headers["X-Content-Type-Options"] = "nosniff";

            return File(stream, contentType, enableRangeProcessing: true);   // video seeking
        }
    }
}