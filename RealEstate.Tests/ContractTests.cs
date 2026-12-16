using System.Net;
using Microsoft.EntityFrameworkCore;
using RealEstate.Domain.Common.Enums;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class ContractTests(TestApp app)
{
    private TestWorld W => app.World;
    private HttpClient Admin => app.Client(W.AdminA);

    [Fact]
    public async Task A_property_that_is_already_rented_cannot_be_contracted() =>
        await (await Admin.Send("POST", "/api/contracts",
            Bodies.RentContract(W.RentedApartmentA.Id, W.ClientOfAgent1.Id, W.Agent1.Id)))
            .ShouldBe(HttpStatusCode.Conflict);

    [Fact]
    public async Task The_contract_type_must_match_the_property_purpose()
    {
        // ApartmentA is for rent only: a sale contract on it makes no sense
        var sale = new
        {
            propertyId = W.ApartmentA.Id,
            clientId = W.ClientOfAgent1.Id,
            agentId = W.Agent1.Id,
            contractType = "Sale",
            amount = 500000m,
            commissionType = "Fixed",
            commission = 10000m,
            startDate = DateTime.UtcNow.Date
        };
        await (await Admin.Send("POST", "/api/contracts", sale)).ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task A_rent_contract_creates_payments_that_add_up_and_marks_the_property_rented()
    {
        var apartment = await app.NewApartmentAsync(W.CompanyA);

        var created = await Admin.Send("POST", "/api/contracts",
            Bodies.RentContract(apartment.Id, W.ClientOfAgent1.Id, W.Agent1.Id, 10000m, "Quarterly"));
        await created.ShouldBe(HttpStatusCode.OK);
        var contractId = await created.CreatedId();

        var payments = (await (await Admin.GetAsync($"/api/payments/contract/{contractId}")).Json())
            .GetProperty("data").EnumerateArray().ToList();
        Assert.Equal(4, payments.Count);
        Assert.Equal(10000m, payments.Sum(p => p.GetProperty("amount").GetDecimal()));

        await using var db = app.NewDb();
        Assert.Equal(PropertyStatus.Rented,
            (await db.Properties.SingleAsync(p => p.Id == apartment.Id)).PropertyStatus);
    }

    [Fact]
    public async Task Cancelling_a_contract_frees_the_property_and_cancels_the_pending_payments()
    {
        var apartment = await app.NewApartmentAsync(W.CompanyA);
        var created = await Admin.Send("POST", "/api/contracts",
            Bodies.RentContract(apartment.Id, W.ClientOfAgent1.Id, W.Agent1.Id));
        await created.ShouldBe(HttpStatusCode.OK);
        var contractId = await created.CreatedId();

        await (await Admin.Send("PATCH", $"/api/contracts/{contractId}/cancel",
            new { id = contractId, cancellationReason = "test" })).ShouldBe(HttpStatusCode.OK);

        await using var db = app.NewDb();
        Assert.Equal(PropertyStatus.Available,
            (await db.Properties.SingleAsync(p => p.Id == apartment.Id)).PropertyStatus);

        var statuses = await db.Payments.Where(p => p.ContractId == contractId)
            .Select(p => p.PaymentStatus).ToListAsync();
        Assert.NotEmpty(statuses);
        Assert.All(statuses, s => Assert.Equal(PaymentStatus.Cancelled, s));
    }

    [Fact]
    public async Task Agents_see_only_their_own_contracts()
    {
        var apartment = await app.NewApartmentAsync(W.CompanyA);
        var created = await Admin.Send("POST", "/api/contracts",
            Bodies.RentContract(apartment.Id, W.ClientOfAgent1.Id, W.Agent1.Id));
        await created.ShouldBe(HttpStatusCode.OK);
        var contractId = await created.CreatedId();

        Assert.Contains(contractId, await (await app.Client(W.Agent1).GetAsync("/api/contracts?pageSize=100")).ItemIds());
        Assert.DoesNotContain(contractId, await (await app.Client(W.Agent2).GetAsync("/api/contracts?pageSize=100")).ItemIds());
        await (await app.Client(W.Agent2).GetAsync($"/api/contracts/{contractId}")).ShouldBe(HttpStatusCode.NotFound);
    }
}