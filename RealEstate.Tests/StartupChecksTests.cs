using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using RealEstate.API.Configuration;
using Xunit;

namespace RealEstate.Tests;

public class StartupChecksTests
{
    private sealed class Env(string name) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = name;
        public string ApplicationName { get; set; } = "tests";
        public string ContentRootPath { get; set; } = "";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private const string GoodKey = "a-long-random-key-that-is-definitely-over-32-characters!";
    private const string Db = "Server=x;Database=y";

    private static IConfiguration Config(params (string Key, string Value)[] values) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(values.Select(v => new KeyValuePair<string, string?>(v.Key, v.Value)))
            .Build();

    private static void Check(IConfiguration config, string environment) =>
        StartupChecks.EnsureConfigured(config, new Env(environment));

    [Fact]
    public void The_placeholder_key_from_the_repository_is_refused()
    {
        var ex = Assert.Throws<InvalidOperationException>(() => Check(Config(
            ("Jwt:Key", "YourSuperSecretKeyHereMustBe32CharactersMinimum!"),
            ("ConnectionStrings:DefaultConnection", Db)), "Development"));
        Assert.Contains("Jwt:Key", ex.Message);
    }

    [Fact]
    public void A_short_key_is_refused() =>
        Assert.Throws<InvalidOperationException>(() => Check(Config(
            ("Jwt:Key", "too-short"), ("ConnectionStrings:DefaultConnection", Db)), "Development"));

    [Fact]
    public void A_missing_connection_string_is_refused() =>
        Assert.Throws<InvalidOperationException>(() => Check(Config(("Jwt:Key", GoodKey)), "Development"));

    [Fact]
    public void Development_needs_only_the_key_and_the_connection_string() =>
        Check(Config(("Jwt:Key", GoodKey), ("ConnectionStrings:DefaultConnection", Db)), "Development");

    [Fact]
    public void Production_also_needs_real_twilio_credentials_and_a_cors_origin()
    {
        var thin = Config(("Jwt:Key", GoodKey), ("ConnectionStrings:DefaultConnection", Db));
        Assert.Throws<InvalidOperationException>(() => Check(thin, "Production"));

        Check(Config(
            ("Jwt:Key", GoodKey), ("ConnectionStrings:DefaultConnection", Db),
            ("Twilio:AuthToken", "a-real-token"), ("Cors:AllowedOrigins:0", "https://app.example.com"),
              ("Frontend:BaseUrl", "https://app.example.com")),
            "Production");
    }
}