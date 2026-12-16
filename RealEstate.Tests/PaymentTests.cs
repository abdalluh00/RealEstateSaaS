
using System.Net;
using Microsoft.EntityFrameworkCore;
using RealEstate.Domain.Common.Enums;
using RealEstate.Tests.Infrastructure;
namespace RealEstate.Tests;

[Collection("api")]
public class PaymentTests(TestApp app)
{
    private TestWorld W => app.World;
    private HttpClient Admin => app.Client(W.AdminA);

    private async Task<Guid> CreateRentContractAsync()
    {
        var apartment = await app.NewApartmentAsync(W.CompanyA);

        var response = await Admin.Send(
            "POST",
            "/api/contracts",
            Bodies.RentContract(
                apartment.Id,
                W.ClientOfAgent1.Id,
                W.Agent1.Id));

        await response.ShouldBe(HttpStatusCode.OK);

        return await response.CreatedId();
    }

    [Fact]
    public async Task Admin_can_mark_pending_payment_as_paid()
    {
        var contractId = await CreateRentContractAsync();

        await using var db = app.NewDb();

        var payment = await db.Payments
            .FirstAsync(p => p.ContractId == contractId);

        var paidDate = DateTime.UtcNow;

        var response = await Admin.Send(
            "PATCH",
            $"/api/payments/{payment.Id}/paid",
            new
            {
                paidDate,
                paymentMethod = "Cash",
                reference = "TEST-RECEIPT-001",
                notes = "Test payment"
            });

        await response.ShouldBe(HttpStatusCode.OK);

        await using var verifyDb = app.NewDb();

        var updated = await verifyDb.Payments
            .SingleAsync(p => p.Id == payment.Id);

        Assert.Equal(PaymentStatus.Paid, updated.PaymentStatus);
        Assert.Equal(paidDate, updated.PaidDate);
        Assert.Equal(PaymentMethod.Cash, updated.PaymentMethod);
        Assert.Equal("TEST-RECEIPT-001", updated.Reference);
        Assert.Equal("Test payment", updated.Notes);
    }

    [Fact]
    public async Task Cannot_mark_an_already_paid_payment_as_paid()
    {
        var contractId = await CreateRentContractAsync();

        await using var db = app.NewDb();

        var payment = await db.Payments
            .FirstAsync(p => p.ContractId == contractId);

        payment.PaymentStatus = PaymentStatus.Paid;

        await db.SaveChangesAsync();

        var response = await Admin.Send(
            "PATCH",
            $"/api/payments/{payment.Id}/paid",
            new
            {
                paidDate = DateTime.UtcNow,
                paymentMethod = "Cash"
            });

        await response.ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Cannot_mark_a_cancelled_payment_as_paid()
    {
        var contractId = await CreateRentContractAsync();

        await using var db = app.NewDb();

        var payment = await db.Payments
            .FirstAsync(p => p.ContractId == contractId);

        payment.PaymentStatus = PaymentStatus.Cancelled;

        await db.SaveChangesAsync();

        var response = await Admin.Send(
            "PATCH",
            $"/api/payments/{payment.Id}/paid",
            new
            {
                paidDate = DateTime.UtcNow,
                paymentMethod = "Cash"
            });

        await response.ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Cannot_mark_another_companys_payment_as_paid()
    {
        // Create a payment belonging to Company A.
        var contractId = await CreateRentContractAsync();

        await using var db = app.NewDb();

        var payment = await db.Payments
            .FirstAsync(p => p.ContractId == contractId);

        // Company B admin tries to access it.
        var companyBAdmin = app.Client(W.AdminB);

        var response = await companyBAdmin.Send(
            "PATCH",
            $"/api/payments/{payment.Id}/paid",
            new
            {
                paidDate = DateTime.UtcNow,
                paymentMethod = "Cash"
            });

        await response.ShouldBe(HttpStatusCode.NotFound);
    }


    [Fact]
    public async Task Contract_payment_summary_returns_correct_totals()
    {
        // Arrange: create a contract with generated payments.
        var contractId = await CreateRentContractAsync();

        decimal expectedTotal;
        decimal expectedCollected;
        decimal expectedRemaining;
        int expectedPaymentCount;

        await using (var db = app.NewDb())
        {
            var payments = await db.Payments
                .Where(p => p.ContractId == contractId)
                .OrderBy(p => p.PaymentNumber)
                .ToListAsync();

            Assert.True(payments.Count >= 4);

            payments[0].PaymentStatus = PaymentStatus.Paid;
            payments[1].PaymentStatus = PaymentStatus.Pending;
            payments[2].PaymentStatus = PaymentStatus.Overdue;
            payments[3].PaymentStatus = PaymentStatus.Cancelled;

            // Calculate expected values before leaving this scope.
            expectedPaymentCount = payments.Count;
            expectedTotal = payments.Sum(p => p.Amount);
            expectedCollected = payments[0].Amount;
            expectedRemaining = payments
                .Where(p => p.PaymentStatus == PaymentStatus.Pending
                         || p.PaymentStatus == PaymentStatus.Overdue)
                .Sum(p => p.Amount);

            await db.SaveChangesAsync();
        }

        // Act
        var response = await Admin.GetAsync(
            $"/api/payments/contract/{contractId}/summary");

        await response.ShouldBe(HttpStatusCode.OK);

        var json = await response.Json();
        var summary = json.GetProperty("data");

        // Assert
        Assert.Equal(contractId, summary.GetProperty("contractId").GetGuid());

        Assert.Equal(expectedPaymentCount,
            summary.GetProperty("totalPayments").GetInt32());

        Assert.Equal(1, summary.GetProperty("paidCount").GetInt32());
        Assert.Equal(expectedPaymentCount - 3,
            summary.GetProperty("pendingCount").GetInt32());
        Assert.Equal(1, summary.GetProperty("overdueCount").GetInt32());
        Assert.Equal(1, summary.GetProperty("cancelledCount").GetInt32());

        Assert.Equal(expectedTotal,
            summary.GetProperty("totalAmount").GetDecimal());

        Assert.Equal(expectedCollected,
            summary.GetProperty("collectedAmount").GetDecimal());

        Assert.Equal(expectedRemaining,
            summary.GetProperty("remainingAmount").GetDecimal());
    }


    [Fact]
    public async Task Admin_can_cancel_a_pending_payment()
    {
        // Arrange
        var contractId = await CreateRentContractAsync();

        Guid paymentId;

        await using (var db = app.NewDb())
        {
            var payment = await db.Payments
                .Where(p => p.ContractId == contractId)
                .OrderBy(p => p.PaymentNumber)
                .FirstAsync();

            paymentId = payment.Id;
        }

        // Act
        var response = await Admin.Send(
            "PATCH",
            $"/api/payments/{paymentId}/cancel",
            new { notes = "Cancelled during testing" });

        await response.ShouldBe(HttpStatusCode.OK);

        // Assert
        await using var checkDb = app.NewDb();

        var cancelledPayment = await checkDb.Payments
            .SingleAsync(p => p.Id == paymentId);

        Assert.Equal(PaymentStatus.Cancelled, cancelledPayment.PaymentStatus);
        Assert.Equal("Cancelled during testing", cancelledPayment.Notes);
    }

    [Fact]
    public async Task Cannot_cancel_a_paid_payment()
    {
        // Arrange
        var contractId = await CreateRentContractAsync();

        Guid paymentId;

        await using (var db = app.NewDb())
        {
            var payment = await db.Payments
                .FirstAsync(p => p.ContractId == contractId);

            payment.PaymentStatus = PaymentStatus.Paid;
            paymentId = payment.Id;

            await db.SaveChangesAsync();
        }

        // Act
        var response = await Admin.Send(
            "PATCH",
            $"/api/payments/{paymentId}/cancel",
            new { notes = "Trying to cancel paid payment" });

        // Assert
        await response.ShouldBe(HttpStatusCode.Conflict);

        await using var checkDb = app.NewDb();

        var unchangedPayment = await checkDb.Payments
            .SingleAsync(p => p.Id == paymentId);

        Assert.Equal(PaymentStatus.Paid, unchangedPayment.PaymentStatus);
    }

    [Fact]
    public async Task Cannot_cancel_an_already_cancelled_payment()
    {
        // Arrange
        var contractId = await CreateRentContractAsync();

        Guid paymentId;

        await using (var db = app.NewDb())
        {
            var payment = await db.Payments
                .FirstAsync(p => p.ContractId == contractId);

            payment.PaymentStatus = PaymentStatus.Cancelled;
            paymentId = payment.Id;

            await db.SaveChangesAsync();
        }

        // Act
        var response = await Admin.Send(
            "PATCH",
            $"/api/payments/{paymentId}/cancel",
            new { notes = "Trying to cancel again" });

        // Assert
        await response.ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Company_B_cannot_cancel_company_A_payment()
    {
        // Arrange
        var contractId = await CreateRentContractAsync();

        Guid paymentId;

        await using (var db = app.NewDb())
        {
            paymentId = await db.Payments
                .Where(p => p.ContractId == contractId)
                .Select(p => p.Id)
                .FirstAsync();
        }

        // Act
        var companyB = app.Client(W.AdminB);

        var response = await companyB.Send(
            "PATCH",
            $"/api/payments/{paymentId}/cancel",
            new { notes = "Unauthorized cancellation" });

        // Assert
        await response.ShouldBe(HttpStatusCode.NotFound);

        await using var checkDb = app.NewDb();

        var payment = await checkDb.Payments
            .SingleAsync(p => p.Id == paymentId);

        Assert.NotEqual(PaymentStatus.Cancelled, payment.PaymentStatus);
    }


}
