using System.Linq.Expressions;
using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Shared.Helpers;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class AuditLogTests(TestApp app)
{
    private const string Password = "Correct#1234";
    private TestWorld W => app.World;

    private async Task<List<AuditLog>> Entries(Expression<Func<AuditLog, bool>> where)
    {
        await using var db = app.NewDb();
        return await db.AuditLogs.AsNoTracking().Where(where)
            .OrderByDescending(a => a.OccurredAt).ToListAsync();
    }

    private async Task<User> NewLoginUserAsync()
    {
        var user = TestWorld.NewUser(W.CompanyA, UserRole.Agent, Guid.NewGuid().ToString("N")[..8]);
        user.PasswordHash = PasswordHelper.Hash(Password);
        await using var db = app.NewDb();
        db.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private Task<HttpResponseMessage> Login(string email, string password) =>
        app.Client().Send("POST", "/api/auth/login", new { email, password });

    [Fact]
    public async Task A_successful_command_is_recorded_with_who_and_what()
    {
        var created = await app.Client(W.AdminA).Send("POST", "/api/apartments", Bodies.Apartment());
        await created.ShouldBe(HttpStatusCode.OK);
        var id = await created.CreatedId();

        var entry = Assert.Single(await Entries(a => a.Action == "CreateApartment" && a.EntityId == id));
        Assert.Equal(AuditOutcome.Succeeded, entry.Outcome);
        Assert.Equal(W.AdminA.Id, entry.UserId);
        Assert.Equal(W.CompanyA.Id, entry.CompanyId);
        Assert.Equal("Admin", entry.UserRole);
    }

    [Fact]
    public async Task A_failed_command_records_the_error_type_and_not_the_message()
    {
        var missing = Guid.NewGuid();
        await (await app.Client(W.AdminA).Send("PATCH", $"/api/contracts/{missing}/cancel",
            new { id = missing, cancellationReason = "test" })).ShouldBe(HttpStatusCode.NotFound);

        var entry = Assert.Single(await Entries(a => a.Action == "CancelContract" && a.EntityId == missing));
        Assert.Equal(AuditOutcome.Failed, entry.Outcome);
        Assert.Equal("NotFoundException", entry.Error);
    }

    [Fact]
    public async Task A_request_refused_by_a_policy_is_recorded_as_denied()
    {
        await (await app.Client(W.Agent1).Send("POST", "/api/contracts", new { })).ShouldBe(HttpStatusCode.Forbidden);

        var entries = await Entries(a => a.Action == "AccessDenied" && a.UserId == W.Agent1.Id
                                      && a.Subject == "POST /api/contracts");
        Assert.NotEmpty(entries);
        Assert.Equal(AuditOutcome.Denied, entries[0].Outcome);
        Assert.Equal(W.CompanyA.Id, entries[0].CompanyId);
    }

    [Fact]
    public async Task Validation_failures_are_not_recorded()
    {
        var before = (await Entries(a => a.Action == "CreateApartment" && a.UserId == W.AdminA.Id)).Count;

        await (await app.Client(W.AdminA).Send("POST", "/api/apartments", new { title = "" }))
            .ShouldBe(HttpStatusCode.BadRequest);

        Assert.Equal(before, (await Entries(a => a.Action == "CreateApartment" && a.UserId == W.AdminA.Id)).Count);
    }

    [Fact]
    public async Task Login_attempts_are_recorded_and_the_password_never_is()
    {
        var user = await NewLoginUserAsync();
        await Login(user.Email, "Wrong-Password-1");
        await Login(user.Email, Password);

        var entries = await Entries(a => a.UserId == user.Id && a.Action == "Login");
        Assert.Contains(entries, a => a.Outcome == AuditOutcome.Failed && a.Subject == user.Email);
        Assert.Contains(entries, a => a.Outcome == AuditOutcome.Succeeded);
        Assert.DoesNotContain(entries, a => $"{a.Subject}{a.Error}{a.UserAgent}".Contains("Wrong-Password-1"));
    }

    [Fact]
    public async Task A_lockout_is_recorded()
    {
        var user = await NewLoginUserAsync();
        for (var i = 0; i < 5; i++) await Login(user.Email, "wrong-password");

        Assert.NotEmpty(await Entries(a => a.UserId == user.Id && a.Action == "AccountLocked"));
    }

    [Fact]
    public async Task Only_the_company_owner_reads_the_log_and_only_their_own_companys_entries()
    {
        await (await app.Client(W.AdminA).GetAsync("/api/audit-logs")).ShouldBe(HttpStatusCode.Forbidden);
        await (await app.Client(W.Agent1).GetAsync("/api/audit-logs")).ShouldBe(HttpStatusCode.Forbidden);

        var mine = await (await app.Client(W.AdminA).Send("POST", "/api/apartments", Bodies.Apartment())).CreatedId();
        var theirs = await (await app.Client(W.AdminB).Send("POST", "/api/apartments", Bodies.Apartment())).CreatedId();

        var res = await app.Client(W.OwnerA).GetAsync("/api/audit-logs?pageSize=100");
        await res.ShouldBe(HttpStatusCode.OK);

        var ids = (await res.Json()).GetProperty("data").GetProperty("items").EnumerateArray()
            .Select(i => i.GetProperty("entityId")).Where(e => e.ValueKind == JsonValueKind.String)
            .Select(e => e.GetGuid()).ToList();

        Assert.Contains(mine, ids);
        Assert.DoesNotContain(theirs, ids);
    }
}