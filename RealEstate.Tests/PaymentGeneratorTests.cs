using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Infrastructure.Services;
using Xunit;

namespace RealEstate.Tests;

public class PaymentGeneratorTests
{
    private static IReadOnlyList<Payment> Generate(
        decimal amount, DateTime start, DateTime end, PaymentCycle cycle) =>
        new PaymentGeneratorService().Generate(Guid.NewGuid(), Guid.NewGuid(), amount, start, end, cycle);

    [Fact]
    public void One_year_paid_monthly_is_twelve_installments_not_thirteen()
    {
        var payments = Generate(12000m, new(2027, 1, 1), new(2028, 1, 1), PaymentCycle.Monthly);
        Assert.Equal(12, payments.Count);
        Assert.All(payments, p => Assert.Equal(1000m, p.Amount));
    }

    [Fact]
    public void One_year_paid_quarterly_is_four_installments()
    {
        var payments = Generate(30000m, new(2027, 1, 1), new(2028, 1, 1), PaymentCycle.Quarterly);
        Assert.Equal(new[] { 7500m, 7500m, 7500m, 7500m }, payments.Select(p => p.Amount));
    }

    [Fact]
    public void The_last_installment_absorbs_the_rounding_so_the_total_is_exact()
    {
        var payments = Generate(10000m, new(2027, 1, 1), new(2027, 4, 1), PaymentCycle.Monthly);
        Assert.Equal(new[] { 3333.33m, 3333.33m, 3333.34m }, payments.Select(p => p.Amount));
        Assert.Equal(10000m, payments.Sum(p => p.Amount));
    }

    [Fact]
    public void Month_end_dates_do_not_drift_after_a_short_month()
    {
        var due = Generate(5000m, new(2027, 1, 31), new(2027, 6, 1), PaymentCycle.Monthly)
            .Select(p => p.DueDate).ToList();
        Assert.Equal(new DateTime(2027, 2, 28), due[1]);
        Assert.Equal(new DateTime(2027, 3, 31), due[2]);   // not the 28th
    }

    [Fact]
    public void A_period_shorter_than_one_cycle_is_a_single_full_installment()
    {
        var payments = Generate(8000m, new(2027, 1, 1), new(2027, 3, 1), PaymentCycle.Annual);
        Assert.Single(payments);
        Assert.Equal(8000m, payments[0].Amount);
    }

    [Fact]
    public void Installments_are_numbered_from_one_in_order()
    {
        var payments = Generate(6000m, new(2027, 1, 1), new(2027, 7, 1), PaymentCycle.Monthly);
        Assert.Equal(Enumerable.Range(1, 6), payments.Select(p => p.PaymentNumber));
    }
}