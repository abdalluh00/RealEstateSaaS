using System.Net;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

// Everything here is Company A's admin reaching for Company B's data
[Collection("api")]
public class TenantIsolationTests(TestApp app)
{
    private TestWorld W => app.World;
    private HttpClient Admin => app.Client(W.AdminA);

    [Fact]
    public async Task Another_companys_apartment_cannot_be_read()
    {
        await (await Admin.GetAsync($"/api/apartments/{W.ApartmentB.Id}")).ShouldBe(HttpStatusCode.NotFound);

        var ids = await (await Admin.GetAsync("/api/apartments?pageSize=100")).ItemIds();
        Assert.Contains(W.ApartmentA.Id, ids);
        Assert.DoesNotContain(W.ApartmentB.Id, ids);
    }

    [Fact]
    public async Task Properties_cannot_be_linked_to_another_companys_owner_or_agent()
    {
        await (await Admin.Send("POST", "/api/apartments", Bodies.Apartment(ownerId: W.PropertyOwnerB.Id)))
            .ShouldBe(HttpStatusCode.NotFound);
        await (await Admin.Send("POST", "/api/apartments", Bodies.Apartment(agentId: W.AgentB.Id)))
            .ShouldBe(HttpStatusCode.NotFound);

        // control: the same request with this company's own owner and agent goes through
        await (await Admin.Send("POST", "/api/apartments", Bodies.Apartment(W.PropertyOwnerA.Id, W.Agent1.Id)))
            .ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Another_companys_client_cannot_be_read()
    {
        await (await Admin.GetAsync($"/api/clients/{W.ClientB.Id}")).ShouldBe(HttpStatusCode.NotFound);

        var ids = await (await Admin.GetAsync("/api/clients?pageSize=100")).ItemIds();
        Assert.DoesNotContain(W.ClientB.Id, ids);
    }

    [Fact]
    public async Task Another_companys_owner_cannot_be_edited()
    {
        var body = new
        {
            id = W.PropertyOwnerB.Id,
            fullName = "Changed",
            phone = TestWorld.NextPhone(),
            ownerType = "Individual",
            isActive = true
        };
        await (await Admin.Send("PUT", $"/api/owners/{W.PropertyOwnerB.Id}", body)).ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Appointments_cannot_use_another_companys_client_or_property()
    {
        var at = Bodies.FreeSlot();

        await (await Admin.Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentA.Id, W.ClientB.Id, W.Agent1.Id, at))).ShouldBe(HttpStatusCode.NotFound);

        await (await Admin.Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentB.Id, W.ClientOfAgent1.Id, W.Agent1.Id, at))).ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Contracts_cannot_target_another_companys_property()
    {
        await (await Admin.Send("POST", "/api/contracts",
            Bodies.RentContract(W.ApartmentB.Id, W.ClientOfAgent1.Id, W.Agent1.Id))).ShouldBe(HttpStatusCode.NotFound);
    }
}