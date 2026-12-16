using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Domain.Entities;
using RealEstate.Infrastructure.Persistence;

namespace RealEstate.Infrastructure.Services
{
    public sealed class AuditLogger(
        IServiceScopeFactory scopes, IRequestContext request, ILogger<AuditLogger> logger) : IAuditLogger
    {
        public async Task LogAsync(AuditEntry e)
        {
            try
            {
                // a scope of its own means a DbContext of its own: a handler that failed halfway
                // can leave unsaved rows in the request's context, and saving those would fail again
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                db.AuditLogs.Add(new AuditLog
                {
                    CompanyId = e.CompanyId,
                    UserId = e.UserId,
                    UserRole = Cut(e.UserRole, 20),
                    Action = Cut(e.Action, 100)!,
                    Outcome = e.Outcome,
                    EntityId = e.EntityId,
                    Subject = Cut(e.Subject, 200),
                    Error = Cut(e.Error, 200),
                    IpAddress = Cut(request.IpAddress, 64),
                    UserAgent = Cut(request.UserAgent, 300)
                });

                // not the request's token: a client that disconnects must not drop the entry
                await db.SaveChangesAsync(CancellationToken.None);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Could not write audit entry {Action}", e.Action);
            }
        }

        private static string? Cut(string? value, int max) =>
            value is null || value.Length <= max ? value : value[..max];
    }
}