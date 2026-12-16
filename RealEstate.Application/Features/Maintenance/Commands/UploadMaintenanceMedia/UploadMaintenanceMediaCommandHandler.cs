using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.Maintenance.Commands.UploadMaintenanceMedia
{
    public sealed class UploadMaintenanceMediaCommandHandler
        : IRequestHandler<UploadMaintenanceMediaCommand, ApiResponse<Guid>>
    {
        private readonly IMaintenanceMediaRepository _mediaRepo;
        private readonly IMaintenanceRepository _maintenance;
        private readonly IFileStorageService _storage;
        private readonly IUnitOfWork _uow;
        private readonly ITenantService _tenant;

        public UploadMaintenanceMediaCommandHandler(ITenantService tenant,
            IMaintenanceMediaRepository mediaRepo,
            IMaintenanceRepository maintenance,
            IFileStorageService storage,
            IUnitOfWork uow)
        {
            _mediaRepo = mediaRepo;
            _maintenance = maintenance;
            _storage = storage;
            _uow = uow;
            _tenant = tenant;   
        }

        public async Task<ApiResponse<Guid>> Handle(
            UploadMaintenanceMediaCommand cmd,
            CancellationToken ct)
        {
            var request = await _maintenance.GetByIdForCommandAsync(
     cmd.MaintenanceRequestId, cmd.CompanyId, ct)
     ?? throw new NotFoundException("طلب الصيانة", cmd.MaintenanceRequestId);

            // the client controls this string: strip any path, and fit the 200-char column
            var safeName = Path.GetFileName(cmd.File.FileName);
            if (safeName.Length > 200) safeName = safeName[^200..];
            var ext = Path.GetExtension(safeName).ToLowerInvariant();

            await using var stream = cmd.File.OpenReadStream();
            var url = await _storage.SaveAsync(
                stream, safeName, $"maintenance/{cmd.MaintenanceRequestId}", ct);

            var media = new MaintenanceMedia
            {
                MaintenanceRequestId = cmd.MaintenanceRequestId,
                CompanyId = cmd.CompanyId,
                FileUrl = url,
                FileName = safeName,
                FileSizeInBytes = cmd.File.Length,
                MimeType = cmd.File.ContentType,
                MediaType = ext == ".mp4" ? MaintenanceMediaType.Video : MaintenanceMediaType.Image,
                Stage = cmd.Stage,
                // from the logged-in user, never from the request body
                UploadedByType = UploadedByType.User,
                UploadedById = _tenant.UserId
            };

            try
            {
                _mediaRepo.Add(media);
                await _uow.SaveChangesAsync(ct);
            }
            catch
            {
                await _storage.DeleteAsync(url, ct);   // no orphan file if the save fails
                throw;
            }

            return ApiResponse<Guid>.Ok(media.Id, "تم رفع الملف بنجاح");
        }
    }
}