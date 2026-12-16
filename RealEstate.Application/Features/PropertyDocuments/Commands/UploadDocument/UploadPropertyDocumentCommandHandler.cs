using MediatR;
using RealEstate.Application.Common.Helpers;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Entities.Properties;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Features.PropertyDocuments.Commands.UploadDocument
{
    public sealed class UploadPropertyDocumentCommandHandler
        : IRequestHandler<UploadPropertyDocumentCommand, ApiResponse<Guid>>
    {
        private readonly IPropertyDocumentRepository _documentRepo;
        private readonly IPropertyRepository _properties;
        private readonly IFileStorageService _storage;
        private readonly IUnitOfWork _uow;

        public UploadPropertyDocumentCommandHandler(
            IPropertyDocumentRepository documentRepo,
            IPropertyRepository properties,
            IFileStorageService storage,
            IUnitOfWork uow)
        {
            _documentRepo = documentRepo;
            _properties = properties;
            _storage = storage;
            _uow = uow;
        }

        public async Task<ApiResponse<Guid>> Handle(UploadPropertyDocumentCommand cmd, CancellationToken ct)
        {
            if (!await _properties.ExistsAsync(cmd.PropertyId, cmd.CompanyId, ct))
                throw new NotFoundException("العقار", cmd.PropertyId);

            var safeName = Path.GetFileName(cmd.File.FileName);
            if (safeName.Length > 200) safeName = safeName[^200..];
            var ext = Path.GetExtension(safeName).ToLowerInvariant();

            await using var stream = cmd.File.OpenReadStream();
            if (!await FileSignature.MatchesAsync(stream, ext, ct))
                throw new ValidationException("الملف تالف أو نوعه لا يطابق امتداده");

            var url = await _storage.SaveAsync(
                stream, safeName, $"properties/{cmd.PropertyId}/documents", ct);

            var document = new PropertyDocument
            {
                PropertyId = cmd.PropertyId,
                CompanyId = cmd.CompanyId,
                DocumentType = cmd.DocumentType,
                DocumentName = cmd.DocumentName.Trim(),
                FileUrl = url,
                DocumentNumber = string.IsNullOrWhiteSpace(cmd.DocumentNumber) ? null : cmd.DocumentNumber.Trim(),
                IssueDate = cmd.IssueDate,
                ExpiryDate = cmd.ExpiryDate,
                Notes = string.IsNullOrWhiteSpace(cmd.Notes) ? null : cmd.Notes.Trim(),
                FileName = safeName,
                FileSizeInBytes = cmd.File.Length,
                MimeType = cmd.File.ContentType
            };

            try
            {
                _documentRepo.Add(document);
                await _uow.SaveChangesAsync(ct);
            }
            catch
            {
                await _storage.DeleteAsync(url, ct);
                throw;
            }

            return ApiResponse<Guid>.Ok(document.Id, "تم رفع المستند بنجاح");
        }
    }
}