using System.Net;
using System.Text.Json;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class AgentOwnershipTests(TestApp app)
{
    private TestWorld W => app.World;

    [Fact]
    public async Task Agents_list_only_their_own_clients_and_admins_list_all()
    {
        var mine = await (await app.Client(W.Agent1).GetAsync("/api/clients?pageSize=100")).ItemIds();
        Assert.Contains(W.ClientOfAgent1.Id, mine);
        Assert.DoesNotContain(W.ClientOfAgent2.Id, mine);
        Assert.DoesNotContain(W.UnassignedClient.Id, mine);

        var all = await (await app.Client(W.AdminA).GetAsync("/api/clients?pageSize=100")).ItemIds();
        Assert.Contains(W.ClientOfAgent2.Id, all);
        Assert.Contains(W.UnassignedClient.Id, all);
    }

    // 404, not 403: other agents' clients should not even be confirmed to exist
    [Theory]
    [InlineData("GET")]
    [InlineData("PUT")]
    [InlineData("PATCH")]
    public async Task Agents_cannot_read_or_change_another_agents_client(string method)
    {
        var id = W.ClientOfAgent2.Id;
        var url = method == "PATCH" ? $"/api/clients/{id}/lead-status" : $"/api/clients/{id}";
        object? body = method switch
        {
            "PUT" => new { id, fullName = "Changed", phone = TestWorld.NextPhone(), isActive = true },
            "PATCH" => new { id, leadStatus = "Prospect" },
            _ => null
        };

        await (await app.Client(W.Agent1).Send(method, url, body)).ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task The_assigned_agent_can_read_their_client() =>
        await (await app.Client(W.Agent2).GetAsync($"/api/clients/{W.ClientOfAgent2.Id}"))
            .ShouldBe(HttpStatusCode.OK);

    [Fact]
    public async Task A_client_an_agent_creates_always_belongs_to_that_agent()
    {
        var agent = app.Client(W.Agent1);

        // the request tries to hand the client to someone else
        var created = await agent.Send("POST", "/api/clients", new
        {
            fullName = "Walk-in",
            phone = TestWorld.NextPhone(),
            assignedAgentId = W.Agent2.Id
        });
        await created.ShouldBe(HttpStatusCode.OK);

        var detail = await agent.GetAsync($"/api/clients/{await created.CreatedId()}");
        await detail.ShouldBe(HttpStatusCode.OK);
        Assert.Equal(W.Agent1.Id,
            (await detail.Json()).GetProperty("data").GetProperty("assignedAgentId").GetGuid());
    }

    [Fact]
    public async Task Clients_cannot_be_reassigned_to_a_viewer_or_to_another_companys_agent()
    {
        var client = TestWorld.NewClient(W.CompanyA, W.Agent1);
        await using (var db = app.NewDb()) { db.Add(client); await db.SaveChangesAsync(); }

        foreach (var target in new[] { W.AgentB.Id, W.ViewerA.Id })
            await (await app.Client(W.AdminA).Send("PATCH", $"/api/clients/{client.Id}/reassign",
                new { id = client.Id, newAgentId = target })).ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Viewers_do_not_see_owner_details_or_documents()
    {
        var viewer = (await (await app.Client(W.ViewerA).GetAsync($"/api/apartments/{W.ApartmentA.Id}")).Json())
            .GetProperty("data");
        Assert.Equal(JsonValueKind.Null, viewer.GetProperty("ownerName").ValueKind);
        Assert.Equal(0, viewer.GetProperty("documents").GetArrayLength());

        // control: the admin sees both, so the viewer's empty result is the rule, not missing data
        var admin = (await (await app.Client(W.AdminA).GetAsync($"/api/apartments/{W.ApartmentA.Id}")).Json())
            .GetProperty("data");
        Assert.Equal(W.PropertyOwnerA.FullName, admin.GetProperty("ownerName").GetString());
        Assert.True(admin.GetProperty("documents").GetArrayLength() >= 1);
    }
}