using System.Net;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class SecurityTests(TestApp app)
{
    private static string Header(HttpResponseMessage r, string name) =>
        r.Headers.TryGetValues(name, out var values) ? string.Join(",", values) : "";

    [Fact]
    public async Task Api_responses_carry_the_security_headers()
    {
        var res = await app.Client(app.World.AdminA).GetAsync("/api/apartments");
        await res.ShouldBe(HttpStatusCode.OK);

        Assert.Equal("nosniff", Header(res, "X-Content-Type-Options"));
        Assert.Equal("DENY", Header(res, "X-Frame-Options"));
        Assert.Contains("default-src 'none'", Header(res, "Content-Security-Policy"));
        Assert.True(res.Headers.CacheControl?.NoStore);
    }

    [Fact]
    public async Task Rejected_requests_carry_them_too()
    {
        var res = await app.Client().GetAsync("/api/apartments");
        await res.ShouldBe(HttpStatusCode.Unauthorized);
        Assert.Equal("nosniff", Header(res, "X-Content-Type-Options"));
    }

    [Fact]
    public async Task Files_keep_their_own_caching_and_get_no_blanket_policy()
    {
        var w = app.World;
        var res = await app.Client(w.AdminA).GetAsync($"/api/files/properties/{w.ApartmentA.Id}/media/photo.jpg");
        await res.ShouldBe(HttpStatusCode.OK);

        Assert.Equal("nosniff", Header(res, "X-Content-Type-Options"));
        Assert.Equal("", Header(res, "Content-Security-Policy"));
        Assert.True(res.Headers.CacheControl?.Private);
    }

    // not served at all outside development, and never at the second default path
    [Theory]
    [InlineData("/jobs")]
    [InlineData("/hangfire")]
    public async Task The_job_dashboard_is_not_served_outside_development(string url) =>
        await (await app.Client().GetAsync(url)).ShouldBe(HttpStatusCode.NotFound);
}