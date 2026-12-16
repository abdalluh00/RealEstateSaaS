using System.Net;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class AccessControlTests(TestApp app)
{
    private TestWorld W => app.World;

    [Theory]
    [InlineData("/api/apartments")]
    [InlineData("/api/properties/dashboard")]
    [InlineData("/api/clients")]
    [InlineData("/api/contracts")]
    [InlineData("/api/appointments")]
    [InlineData("/api/maintenance")]
    [InlineData("/api/owners")]
    [InlineData("/api/payments/contract/00000000-0000-0000-0000-000000000000")]
    [InlineData("/api/cheques/contract/00000000-0000-0000-0000-000000000000")]
    public async Task Anonymous_requests_are_rejected(string url) =>
        await (await app.Client().GetAsync(url)).ShouldBe(HttpStatusCode.Unauthorized);

    // Viewers only see properties; everything that touches people or money is closed to them
    [Theory]
    [InlineData("/api/clients")]
    [InlineData("/api/contracts")]
    [InlineData("/api/appointments")]
    [InlineData("/api/maintenance")]
    [InlineData("/api/owners")]
    [InlineData("/api/users")]
    [InlineData("/api/payments/contract/00000000-0000-0000-0000-000000000000")]
    public async Task Viewers_are_kept_out_of_staff_endpoints(string url) =>
        await (await app.Client(W.ViewerA).GetAsync(url)).ShouldBe(HttpStatusCode.Forbidden);

    // also catches a misspelled role name in the policies: every viewer request would be a 403
    [Theory]
    [InlineData("/api/apartments")]
    [InlineData("/api/properties/dashboard")]
    public async Task Viewers_can_read_properties(string url) =>
        await (await app.Client(W.ViewerA).GetAsync(url)).ShouldBe(HttpStatusCode.OK);

    [Theory]
    [InlineData("POST", "/api/contracts")]
    [InlineData("POST", "/api/apartments")]
    [InlineData("POST", "/api/owners")]
    [InlineData("GET", "/api/users")]
    [InlineData("GET", "/api/payments/contract/00000000-0000-0000-0000-000000000000")]
    [InlineData("GET", "/api/cheques/contract/00000000-0000-0000-0000-000000000000")]
    [InlineData("PATCH", "/api/clients/00000000-0000-0000-0000-000000000000/reassign")]
    [InlineData("DELETE", "/api/clients/00000000-0000-0000-0000-000000000000")]
    public async Task Agents_cannot_use_admin_endpoints(string method, string url) =>
        await (await app.Client(W.Agent1).Send(method, url, method is "POST" or "PATCH" ? new { } : null))
            .ShouldBe(HttpStatusCode.Forbidden);

    // the company's Owner role must pass wherever an Admin does
    [Fact]
    public async Task The_company_owner_and_admin_can_create_property_owners()
    {
        foreach (var user in new[] { W.OwnerA, W.AdminA })
        {
            var body = new { fullName = "New owner", phone = TestWorld.NextPhone(), ownerType = "Individual" };
            await (await app.Client(user).Send("POST", "/api/owners", body)).ShouldBe(HttpStatusCode.OK);
        }
    }
}