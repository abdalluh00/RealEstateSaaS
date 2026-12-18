using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Entities.Properties;
using RealEstate.Domain.Interfaces;
using RealEstate.Infrastructure.Persistence;
using Xunit;

namespace RealEstate.Tests.Infrastructure;

[CollectionDefinition("api")]
public sealed class ApiCollection : ICollectionFixture<TestApp> { }

// One shared host for the whole run. Do not use WithWebHostBuilder: a second host in the
// same process trips Serilog's frozen bootstrap logger.
public sealed class TestApp : WebApplicationFactory<Program>, IAsyncLifetime
{
    private static readonly string Connection =
        Environment.GetEnvironmentVariable("TEST_DB_CONNECTION")
        ?? "Server=(localdb)\\MSSQLLocalDB;Database=RealEstateSaas_Tests;Trusted_Connection=True;" +
           "MultipleActiveResultSets=True;TrustServerCertificate=True;";

    public string StorageRoot { get; } =
        Path.Combine(Path.GetTempPath(), $"realestate-tests-{Guid.NewGuid():N}");

    public TestWorld World { get; private set; } = null!;

    public TestApp()
    {
        // Environment variables are read by WebApplication.CreateBuilder itself, so they also
        // reach settings that Program.cs reads eagerly while it registers services.
        Set("ConnectionStrings__DefaultConnection", Connection);
        Set("Storage__RootPath", StorageRoot);
        Set("Frontend__BaseUrl", "http://localhost:3000");
        foreach (var limit in new[]
        {
            "General", "Auth__Login", "Auth__ResetPassword", "Auth__ChangePassword", "Auth__AcceptInvitation"
        })
{
            Set($"RateLimiting__{limit}__PermitLimit", "1000000");
}
        // Test-only JWT signing key.
        Set("Jwt__Key",
            "tests-only-signing-key-0123456789-abcdefghijklmnopqrstuvwxyz");

        // Fake Twilio credentials for tests.
        Set("Twilio__AccountSid", "test-sid");
        Set("Twilio__AuthToken", "test-token");
        Set("Twilio__WhatsAppFrom", "whatsapp:+10000000000");
    }

    private static void Set(string key, string value) => Environment.SetEnvironmentVariable(key, value);

    // "Testing" keeps Swagger and the development data seeder out of the way
    protected override void ConfigureWebHost(IWebHostBuilder builder) => builder.UseEnvironment("Testing");

    async Task IAsyncLifetime.InitializeAsync()
    {
        var catalog = new SqlConnectionStringBuilder(Connection).InitialCatalog;
        if (!catalog.Contains("test", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException(
                $"Refusing to reset database '{catalog}': a test database name must contain 'test'.");

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer(Connection, b => b.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName))
            .Options;

        await using (var db = new AppDbContext(options))
        {
            await db.Database.EnsureDeletedAsync();
            await db.Database.MigrateAsync();            // the real migrations: a broken one fails here
            World = await TestWorld.SeedAsync(db, StorageRoot);
        }

        // Build the host now and confirm where it points, before any test sends a request.
        using var scope = Services.CreateScope();
        var connected = scope.ServiceProvider.GetRequiredService<AppDbContext>()
            .Database.GetDbConnection().Database;
        if (!string.Equals(connected, catalog, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException(
                $"The app is connected to '{connected}', not '{catalog}'. Aborting before any request is sent.");
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        try { Directory.Delete(StorageRoot, recursive: true); } catch { /* best effort */ }
    }

    // ── Clients ──────────────────────────────────────────────────────────

    // no user = anonymous
    public HttpClient Client(User? user = null)
    {
        var client = CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = false          // the cookie header is set by hand below
        });

        if (user is not null)
        {
            using var scope = Services.CreateScope();
            var token = scope.ServiceProvider.GetRequiredService<IJwtService>().GenerateAccessToken(user);
            client.DefaultRequestHeaders.Add("Cookie", $"access_token={token}");
        }
        return client;
    }

    // ── Direct database access, for arranging and checking state ─────────

    public AppDbContext NewDb() =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(Connection).Options);

    public async Task<ApartmentProperty> NewApartmentAsync(
        Company company,
        PropertyStatus status = PropertyStatus.Available,
        PropertyPurpose purpose = PropertyPurpose.ForRent)
    {
        var apartment = TestWorld.NewApartment(company, null, null, status, purpose);
        await using var db = NewDb();
        db.Add(apartment);
        await db.SaveChangesAsync();
        return apartment;
    }

    public async Task<Appointment> NewAppointmentAsync(User agent, Client client, ApartmentProperty property)
    {
        var appointment = TestWorld.NewAppointment(agent, client, property);
        await using var db = NewDb();
        db.Add(appointment);
        await db.SaveChangesAsync();
        return appointment;
    }
}