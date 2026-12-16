using System.Net;
using Microsoft.Extensions.DependencyInjection;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Infrastructure.Services;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class FileAccessTests(TestApp app)
{
    private TestWorld W => app.World;
    private string Photo => $"/api/files/properties/{W.ApartmentA.Id}/media/photo.jpg";
    private string Deed => $"/api/files/properties/{W.ApartmentA.Id}/documents/deed.pdf";

    [Fact]
    public async Task Staff_of_the_owning_company_can_read_files()
    {
        var photo = await app.Client(W.AdminA).GetAsync(Photo);
        await photo.ShouldBe(HttpStatusCode.OK);
        Assert.Equal(TestWorld.PhotoBytes, await photo.Content.ReadAsByteArrayAsync());

        await (await app.Client(W.Agent1).GetAsync(Deed)).ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Anonymous_requests_for_files_are_rejected() =>
        await (await app.Client().GetAsync(Photo)).ShouldBe(HttpStatusCode.Unauthorized);

    // 404, not 403: nothing reveals that the file exists
    [Fact]
    public async Task Another_company_cannot_read_the_files()
    {
        await (await app.Client(W.AdminB).GetAsync(Photo)).ShouldBe(HttpStatusCode.NotFound);
        await (await app.Client(W.AdminB).GetAsync(Deed)).ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Viewers_can_see_photos_but_not_documents()
    {
        await (await app.Client(W.ViewerA).GetAsync(Photo)).ShouldBe(HttpStatusCode.OK);
        await (await app.Client(W.ViewerA).GetAsync(Deed)).ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_file_that_does_not_exist_is_a_404() =>
        await (await app.Client(W.AdminA).GetAsync(
            $"/api/files/properties/{W.ApartmentA.Id}/media/missing.jpg")).ShouldBe(HttpStatusCode.NotFound);

    // HttpClient normalises ".." out of a URL before sending, so this is tested directly
    [Fact]
    public async Task Paths_that_try_to_leave_their_folder_are_refused()
    {
        await using var db = app.NewDb();
        var access = new FileAccessService(db);

        var sneaky = $"properties/{W.ApartmentA.Id}/media/../../{W.ApartmentB.Id}/media/photo.jpg";
        Assert.False(await access.CanReadAsync(sneaky, W.CompanyA.Id, false, CancellationToken.None));
        Assert.True(await access.CanReadAsync(
            $"properties/{W.ApartmentA.Id}/media/photo.jpg", W.CompanyA.Id, false, CancellationToken.None));

        using var scope = app.Services.CreateScope();
        var storage = scope.ServiceProvider.GetRequiredService<IFileStorageService>();
        Assert.Null(storage.OpenRead("../../appsettings.json"));
        Assert.Null(storage.OpenRead("/api/files/../../appsettings.json"));

        using var found = storage.OpenRead($"properties/{W.ApartmentA.Id}/media/photo.jpg");
        Assert.NotNull(found);
    }
}