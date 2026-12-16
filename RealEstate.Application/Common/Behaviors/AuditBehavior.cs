using System.Reflection;
using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Shared.Common.Exceptions;

namespace RealEstate.Application.Common.Behaviors
{
    // Outermost behavior, so it also sees what AuthorizationBehavior throws.
    // Records who did what and how it ended. Request contents are never stored:
    // they carry passwords, IBANs, ID numbers and tokens.
    public sealed class AuditBehavior<TRequest, TResponse>(IAuditLogger audit, ITenantService tenant)
        : IPipelineBehavior<TRequest, TResponse> where TRequest : notnull
    {
        private const string Suffix = "Command";

        // convention: commands change state, queries read. Anonymous auth requests (login and the
        // like) log themselves, because nobody is signed in yet when they run.
        private static readonly bool Audited =
            typeof(TRequest).Name.EndsWith(Suffix) &&
            !typeof(IAuthRequest).IsAssignableFrom(typeof(TRequest));

        private static readonly string ActionName =
            Audited ? typeof(TRequest).Name[..^Suffix.Length] : typeof(TRequest).Name;

        private static readonly string[] IdNames =
            ["Id", "MediaId", "DocumentId", "MaintenanceRequestId", "ContractId", "PropertyId"];

        private static readonly PropertyInfo? RequestId = IdNames
            .Select(n => typeof(TRequest).GetProperty(n))
            .FirstOrDefault(p => p?.PropertyType == typeof(Guid));

        private static readonly PropertyInfo? Success = typeof(TResponse).GetProperty("Success");
        private static readonly PropertyInfo? Data = typeof(TResponse).GetProperty("Data");

        public async Task<TResponse> Handle(
            TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken ct)
        {
            if (!Audited) return await next();

            TResponse response;
            try
            {
                response = await next();
            }
            catch (Exception ex)
            {
                var outcome = ex is ForbiddenException or UnauthorizedException
                    ? AuditOutcome.Denied : AuditOutcome.Failed;
                await audit.LogAsync(Entry(request, default, outcome) with { Error = ex.GetType().Name });
                throw;
            }

            // a failed validation is an unsuccessful response, not an exception: noise, not an event
            if (Success?.GetValue(response) is false) return response;

            await audit.LogAsync(Entry(request, response, AuditOutcome.Succeeded));
            return response;
        }

        private AuditEntry Entry(TRequest request, TResponse? response, AuditOutcome outcome)
        {
            // the id from the request (cancel, update, delete...), else the id a create returned
            Guid? entityId = RequestId?.GetValue(request) is Guid id && id != Guid.Empty ? id : null;
            if (entityId is null && response is not null &&
                Data?.GetValue(response) is Guid created && created != Guid.Empty)
                entityId = created;

            return new AuditEntry(ActionName, outcome)
            {
                CompanyId = SafeGuid(() => tenant.CompanyId),
                UserId = SafeGuid(() => tenant.UserId),
                UserRole = SafeString(() => tenant.Role),
                EntityId = entityId
            };
        }

        // when the caller isn't identified the lookup can throw, and that must not hide the real error
        private static Guid? SafeGuid(Func<Guid?> read)
        {
            try { return read(); } catch { return null; }
        }

        private static string? SafeString(Func<string?> read)
        {
            try { return read(); } catch { return null; }
        }
    }
}