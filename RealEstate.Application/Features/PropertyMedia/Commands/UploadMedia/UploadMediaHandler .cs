using MediatR;
using RealEstate.Application.Common.Helpers;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;
namespace RealEstate.Application.Features.PropertyMedia.Commands.UploadMedia
{
    public sealed class UploadPropertyMediaCommandHandler
        : IRequestHandler<UploadPropertyMediaCommand, ApiResponse<Guid>>
    {
        private readonly IPropertyMediaRepository _mediaRepo;
        private readonly IPropertyRepository _properties;
        private readonly IFileStorageService _storage;
        private readonly IUnitOfWork _uow;

        public UploadPropertyMediaCommandHandler(
            IPropertyMediaRepository mediaRepo,
            IPropertyRepository properties,
            IFileStorageService storage,
            IUnitOfWork uow)
        {
            _mediaRepo = mediaRepo;
            _properties = properties;
            _storage = storage;
            _uow = uow;
        }

        public async Task<ApiResponse<Guid>> Handle(UploadPropertyMediaCommand cmd, CancellationToken ct)
        {
            if (!await _properties.ExistsAsync(cmd.PropertyId, cmd.CompanyId, ct))
                throw new NotFoundException("العقار", cmd.PropertyId);

            // the client controls this string: strip any path, and fit the 200-char column
            var safeName = Path.GetFileName(cmd.File.FileName);
            if (safeName.Length > 200) safeName = safeName[^200..];
            var ext = Path.GetExtension(safeName).ToLowerInvariant();

            await using var stream = cmd.File.OpenReadStream();
            if (!await FileSignature.MatchesAsync(stream, ext, ct))
                throw new ValidationException("الملف تالف أو نوعه لا يطابق امتداده");

            var mediaType = ext == ".mp4" ? MediaType.Video : MediaType.Image;
            var url = await _storage.SaveAsync(
                stream, safeName, $"properties/{cmd.PropertyId}/media", ct);

            // only an image can be the cover
            var hasCover = await _mediaRepo.HasCoverAsync(cmd.PropertyId, ct);

            var media = new Domain.Entities.Properties.PropertyMedia
            {
                PropertyId = cmd.PropertyId,
                CompanyId = cmd.CompanyId,
                MediaUrl = url,
                MediaType = mediaType,
                Title = cmd.Title,
                Description = cmd.Description,
                SortOrder = cmd.SortOrder,
                IsCover = mediaType == MediaType.Image && !hasCover,
                FileName = safeName,
                FileSizeInBytes = cmd.File.Length,
                MimeType = cmd.File.ContentType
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