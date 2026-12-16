using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using RealEstate.Application.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Interfaces;
using RealEstate.Infrastructure.Persistence;

namespace RealEstate.Infrastructure.Jobs
{
    public class NotificationJobService : INotificationJobService
    {
        private readonly AppDbContext _context;
        private readonly IWhatsAppService _whatsApp;
        private readonly IPaymentRepository _payments;
        private readonly ILogger<NotificationJobService> _logger;

        public NotificationJobService(
            AppDbContext context,
            IWhatsAppService whatsApp,
            IPaymentRepository payments,
            ILogger<NotificationJobService> logger)
        {
            _context = context;
            _whatsApp = whatsApp;
            _payments = payments;
            _logger = logger;
        }



        public void ScheduleJobs()
        {
            RecurringJob.AddOrUpdate(
                 "cleanup-expired-tokens",
                () => CleanupExpiredTokensAsync(),
                  "0 2 * * *"); // 2am daily
            RecurringJob.AddOrUpdate(
                "payment-reminders",
                () => SendPaymentRemindersAsync(),
                "0 8 * * *");

            RecurringJob.AddOrUpdate(
                "contract-expiry-alerts",
                () => SendContractExpiryAlertsAsync(),
                "0 9 * * *");

            RecurringJob.AddOrUpdate(
                "appointment-reminders",
                () => SendAppointmentRemindersAsync(),
                "0 7 * * *");

            RecurringJob.AddOrUpdate(
                "mark-overdue-payments",
                () => MarkOverduePaymentsAsync(),
                "0 1 * * *");
            RecurringJob.AddOrUpdate(
                "expire-contracts",
                () => ExpireContractsAsync(),
                "30 1 * * *");

            _logger.LogInformation("Background jobs scheduled successfully");
        }

        public async Task CleanupExpiredTokensAsync()
        {
            var cutoff = DateTime.UtcNow.AddDays(-7);
            // Keep revoked tokens for 7 days for audit purposes
            // then delete

            var expiredTokens = await _context.RefreshTokens
                .Where(t => t.ExpiresAt < cutoff ||
                           (t.IsRevoked && t.RevokedAt < cutoff))
                .ToListAsync();

            _context.RefreshTokens.RemoveRange(expiredTokens);
            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "Cleaned up {Count} expired refresh tokens",
                expiredTokens.Count);
        }

        // 1 — تذكير الدفعات قبل 3 أيام
        public async Task SendPaymentRemindersAsync()
        {
            var today = DateTime.UtcNow.Date;
            var targetDate = today.AddDays(3);

            var payments = await _context.Payments
                .AsNoTracking()
                .Include(p => p.Contract)
                    .ThenInclude(c => c.Client)
                .Include(p => p.Contract)
                    .ThenInclude(c => c.Property)
                .Where(p => p.PaymentStatus == PaymentStatus.Pending
                         && p.DueDate.Date >= today
                         && p.DueDate.Date <= targetDate)
                .ToListAsync();

            _logger.LogInformation(
                "Sending {Count} payment reminders", payments.Count);

            foreach (var payment in payments)
                await _whatsApp.SendPaymentReminderAsync(
                    payment.Contract.Client.Phone,
                    payment.Contract.Client.FullName,
                    payment.Amount,
                    payment.DueDate);
        }

        // 2 — تنبيه انتهاء العقود قبل 30 يوم
        public async Task SendContractExpiryAlertsAsync()
        {
            var today = DateTime.UtcNow.Date;
            var targetDate = today.AddDays(30);

            var contracts = await _context.Contracts
                .AsNoTracking()
                .Include(c => c.Client)
                .Include(c => c.Property)
                .Where(c => c.ContractStatus == ContractStatus.Active
                         && c.EndDate.HasValue
                         && c.EndDate.Value.Date >= today
                         && c.EndDate.Value.Date <= targetDate)
                .ToListAsync();

            _logger.LogInformation(
                "Sending {Count} contract expiry alerts", contracts.Count);

            foreach (var contract in contracts)
                await _whatsApp.SendContractExpiryAsync(
                    contract.Client.Phone,
                    contract.Client.FullName,
                    contract.EndDate!.Value,
                    contract.Property.Title);
        }

        // 3 — تذكير المواعيد قبل يوم
        public async Task SendAppointmentRemindersAsync()
        {
            var tomorrow = DateTime.UtcNow.AddDays(1).Date;

            var appointments = await _context.Appointments
                .AsNoTracking()
                .Include(a => a.Client)
                .Include(a => a.Property)
                .Where(a => a.Status == AppointmentStatus.Confirmed
                         && a.ScheduledAt.Date == tomorrow)
                .ToListAsync();

            _logger.LogInformation(
                "Sending {Count} appointment reminders", appointments.Count);

            foreach (var appointment in appointments)
                await _whatsApp.SendAppointmentReminderAsync(
                    appointment.Client.Phone,
                    appointment.Client.FullName,
                    appointment.ScheduledAt,
                    appointment.Property.Title);
        }

        // 4 — تحديث الدفعات المتأخرة
        public async Task MarkOverduePaymentsAsync()
        {
            var count = await _payments.MarkOverdueAsync();
            _logger.LogInformation("Marked {Count} payments as Overdue", count);
        }

        // 5 — تحديث العقود المنتهية    
        public async Task ExpireContractsAsync()
        {
            var cutoff = DateTime.UtcNow.AddDays(-1);

            var expired = await _context.Contracts
                .Where(c => c.ContractStatus == ContractStatus.Active
                         && c.ContractType == ContractType.Rent
                         && c.EndDate != null
                         && c.EndDate < cutoff)
                .ToListAsync();

            if (expired.Count == 0) return;

            var expiredIds = expired.Select(c => c.Id).ToList();
            var propertyIds = expired.Select(c => c.PropertyId).Distinct().ToList();

            // a property that still has another active contract must stay rented
            var stillLeased = await _context.Contracts
                .Where(c => propertyIds.Contains(c.PropertyId)
                         && c.ContractStatus == ContractStatus.Active
                         && !expiredIds.Contains(c.Id))
                .Select(c => c.PropertyId)
                .Distinct()
                .ToListAsync();

            var properties = await _context.Properties
                .Where(p => propertyIds.Contains(p.Id) && p.PropertyStatus == PropertyStatus.Rented)
                .ToListAsync();

            foreach (var c in expired) c.ContractStatus = ContractStatus.Expired;

            foreach (var p in properties)
                if (!stillLeased.Contains(p.Id))
                    p.PropertyStatus = PropertyStatus.Available;

            await _context.SaveChangesAsync();
            _logger.LogInformation("Expired {Count} contracts", expired.Count);
        }

    }
}