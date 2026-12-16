using System.Net;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class AppointmentTests(TestApp app)
{
    private TestWorld W => app.World;

    [Fact]
    public async Task Agents_can_book_for_their_own_clients() =>
        await (await app.Client(W.Agent1).Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentA.Id, W.ClientOfAgent1.Id, W.Agent1.Id, Bodies.FreeSlot())))
            .ShouldBe(HttpStatusCode.OK);

    [Fact]
    public async Task Agents_cannot_book_in_another_agents_name() =>
        await (await app.Client(W.Agent1).Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentA.Id, W.ClientOfAgent1.Id, W.Agent2.Id, Bodies.FreeSlot())))
            .ShouldBe(HttpStatusCode.Forbidden);

    [Fact]
    public async Task Agents_cannot_book_another_agents_client() =>
        await (await app.Client(W.Agent1).Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentA.Id, W.ClientOfAgent2.Id, W.Agent1.Id, Bodies.FreeSlot())))
            .ShouldBe(HttpStatusCode.NotFound);

    [Fact]
    public async Task A_property_that_is_not_available_cannot_be_booked() =>
        await (await app.Client(W.AdminA).Send("POST", "/api/appointments",
            Bodies.Booking(W.RentedApartmentA.Id, W.ClientOfAgent1.Id, W.Agent1.Id, Bodies.FreeSlot())))
            .ShouldBe(HttpStatusCode.Conflict);

    [Fact]
    public async Task Overlapping_slots_are_refused_but_back_to_back_ones_are_fine()
    {
        var agent = app.Client(W.Agent1);
        var ten = Bodies.FreeSlot(10);

        await (await agent.Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentA.Id, W.ClientOfAgent1.Id, W.Agent1.Id, ten, minutes: 60)))
            .ShouldBe(HttpStatusCode.OK);

        await (await agent.Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentA.Id, W.ClientOfAgent1.Id, W.Agent1.Id, ten.AddMinutes(30))))
            .ShouldBe(HttpStatusCode.Conflict);

        await (await agent.Send("POST", "/api/appointments",
            Bodies.Booking(W.ApartmentA.Id, W.ClientOfAgent1.Id, W.Agent1.Id, ten.AddMinutes(60))))
            .ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Agents_list_only_their_own_appointments()
    {
        var ids = await (await app.Client(W.Agent1).GetAsync("/api/appointments?pageSize=100")).ItemIds();
        Assert.Contains(W.AppointmentOfAgent1.Id, ids);
        Assert.DoesNotContain(W.AppointmentOfAgent2.Id, ids);
    }

    [Theory]
    [InlineData("confirm")]
    [InlineData("cancel")]
    [InlineData("complete")]
    [InlineData("no-show")]
    public async Task Agents_cannot_act_on_another_agents_appointment(string action)
    {
        var id = W.AppointmentOfAgent2.Id;
        object? body = action switch
        {
            "cancel" => new { id, cancellationReason = "test" },
            "complete" => new { id, actualVisitAt = DateTime.UtcNow.AddHours(-1), result = "Interested" },
            _ => null
        };

        await (await app.Client(W.Agent1).Send("PATCH", $"/api/appointments/{id}/{action}", body))
            .ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Admins_and_the_owning_agent_can_confirm_and_a_second_confirm_is_refused()
    {
        var asAdmin = await app.NewAppointmentAsync(W.Agent2, W.ClientOfAgent2, W.ApartmentA);
        await (await app.Client(W.AdminA).Send("PATCH", $"/api/appointments/{asAdmin.Id}/confirm"))
            .ShouldBe(HttpStatusCode.OK);

        var asAgent = await app.NewAppointmentAsync(W.Agent2, W.ClientOfAgent2, W.ApartmentA);
        var agent2 = app.Client(W.Agent2);
        await (await agent2.Send("PATCH", $"/api/appointments/{asAgent.Id}/confirm")).ShouldBe(HttpStatusCode.OK);
        await (await agent2.Send("PATCH", $"/api/appointments/{asAgent.Id}/confirm")).ShouldBe(HttpStatusCode.Conflict);
    }
}