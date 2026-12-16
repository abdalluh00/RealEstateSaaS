using RealEstate.Application.DTOs.Audit;
using RealEstate.Domain.Common.Enums;
using RealEstate.Shared.Common;


namespace RealEstate.Application.Interfaces
{
    public interface IAuditLogRepository
    {
        Task<PagedResult<AuditLogDto>> GetPagedAsync(
            Guid companyId, Guid? userId, string? action, AuditOutcome? outcome,
            DateTime? from, DateTime? to, int page, int pageSize, CancellationToken ct = default);
    }
}
