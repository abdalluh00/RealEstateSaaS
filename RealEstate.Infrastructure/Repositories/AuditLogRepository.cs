using Microsoft.EntityFrameworkCore;
using RealEstate.Application.DTOs.Audit;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Infrastructure.Persistence;
using RealEstate.Shared.Common;

namespace RealEstate.Infrastructure.Repositories
{
    public sealed class AuditLogRepository(AppDbContext context) : IAuditLogRepository
    {
        public async Task<PagedResult<AuditLogDto>> GetPagedAsync(
            Guid companyId, Guid? userId, string? action, AuditOutcome? outcome,
            DateTime? from, DateTime? to, int page, int pageSize, CancellationToken ct = default)
        {
            var query = context.AuditLogs.AsNoTracking().Where(a => a.CompanyId == companyId);

            if (userId.HasValue) query = query.Where(a => a.UserId == userId);
            if (!string.IsNullOrWhiteSpace(action)) query = query.Where(a => a.Action.Contains(action));
            if (outcome.HasValue) query = query.Where(a => a.Outcome == outcome.Value);
            if (from.HasValue) query = query.Where(a => a.OccurredAt >= from);
            if (to.HasValue) query = query.Where(a => a.OccurredAt <= to);

            var total = await query.CountAsync(ct);

            var items = await query
                .OrderByDescending(a => a.OccurredAt)
                .Skip((page - 1) * pageSize).Take(pageSize)
                .Select(a => new AuditLogDto
                {
                    Id = a.Id,
                    OccurredAt = a.OccurredAt,
                    Action = a.Action,
                    Outcome = a.Outcome.ToString(),
                    UserId = a.UserId,
                    UserRole = a.UserRole,
                    // IgnoreQueryFilters: a deactivated or deleted user's name must still show in history
                    UserName = context.Users.IgnoreQueryFilters()
                        .Where(u => u.Id == a.UserId).Select(u => u.FullName).FirstOrDefault(),
                    EntityId = a.EntityId,
                    Subject = a.Subject,
                    Error = a.Error,
                    IpAddress = a.IpAddress,
                    UserAgent = a.UserAgent
                })
                .ToListAsync(ct);

            // build the result exactly as OwnerRepository.GetPagedAsync does
            return PagedResult<AuditLogDto>.Create(
                            items, total, page, pageSize);
        }
    }
}
