using System.Net;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class PropertyCodeTests(TestApp app)
{
    [Fact]
    public async Task A_new_property_gets_a_fresh_code_after_an_earlier_one_was_deleted()
    {
        var admin = app.Client(app.World.AdminA);

        var first = await admin.Send("POST", "/api/apartments", Bodies.Apartment());
        await first.ShouldBe(HttpStatusCode.OK);
        await (await admin.Send("POST", "/api/apartments", Bodies.Apartment())).ShouldBe(HttpStatusCode.OK);

        await (await admin.Send("DELETE", $"/api/apartments/{await first.CreatedId()}"))
            .ShouldBe(HttpStatusCode.OK);

        await (await admin.Send("POST", "/api/apartments", Bodies.Apartment())).ShouldBe(HttpStatusCode.OK);
    }
}