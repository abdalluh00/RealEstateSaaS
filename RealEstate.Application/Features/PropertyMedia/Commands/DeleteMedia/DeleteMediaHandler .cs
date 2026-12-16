using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;
using RealEstate.Domain.Common.Enums;
using Microsoft.EntityFrameworkCore;

namespace RealEstate.Application.Features.PropertyMedia.Commands.DeleteMedia
{
    public sealed class DeleteMediaCommandHandler
        : IRequestHandler<DeleteMediaCommand, ApiResponse<bool>>
    {
        private readonly IPropertyMediaRepository _mediaRepo;
        private readonly IFileStorageService _storage;
        private readonly IUnitOfWork _uow;

        public DeleteMediaCommandHandler(
            IPropertyMediaRepository mediaRepo,
            IFileStorageService storage,
            IUnitOfWork uow)
        {
            _mediaRepo = mediaRepo;
            _storage = storage;
            _uow = uow;
        }

        public async Task<ApiResponse<bool>> Handle(DeleteMediaCommand cmd, CancellationToken ct)
        {
            var media = await _mediaRepo.GetByIdForCommandAsync(cmd.MediaId, cmd.CompanyId, ct);
            if (media is null || media.PropertyId != cmd.PropertyId)
                throw new NotFoundException("الملف", cmd.MediaId);

            var url = media.MediaUrl;
            var wasCover = media.IsCover;

            _mediaRepo.HardDelete(media);

            if (wasCover)
            {
                // a property never loses its cover by accident: the next image takes over
                var next = await _mediaRepo.Query()
                    .Where(m => m.PropertyId == cmd.PropertyId
                             && m.Id != media.Id
                             && m.MediaType == MediaType.Image)
                    .OrderBy(m => m.SortOrder).ThenBy(m => m.CreatedAt)
                    .FirstOrDefaultAsync(ct);
                if (next is not null) next.IsCover = true;
            }

            await _uow.SaveChangesAsync(ct);
            // after the save: a failed save never leaves a record pointing at a deleted file
            await _storage.DeleteAsync(url, ct);

            return ApiResponse<bool>.Ok(true, "تم حذف الملف بنجاح");
        }
    }
}