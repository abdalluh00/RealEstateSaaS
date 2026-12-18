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
public class UserManagementTests(TestApp app)
{
    private const string Password = "Brand#New5678";
    private TestWorld W => app.World;
    private HttpClient Owner => app.Client(W.OwnerA);
    private HttpClient Admin => app.Client(W.AdminA);

    private static string NewEmail() => $"{Guid.NewGuid():N}@tests.local";

    private static object InviteBody(string role, string? email = null) => new
    {
        fullName = "New person",
        email = email ?? NewEmail(),
        phone = TestWorld.NextPhone(),
        role
    };

    private async Task<User> NewUserAsync(UserRole role, bool withPassword = false)
    {
        var user = TestWorld.NewUser(W.CompanyA, role, Guid.NewGuid().ToString("N")[..8]);
        if (withPassword) user.PasswordHash = PasswordHelper.Hash(Password);
        await using var db = app.NewDb();
        db.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private static string TokenFrom(JsonElement invite) =>
        Uri.UnescapeDataString(invite.GetProperty("data").GetProperty("invitationLink").GetString()!.Split("token=")[1]);

    private Task<HttpResponseMessage> Accept(string token) =>
        app.Client().Send("POST", "/api/auth/accept-invitation", new { token, password = Password, confirmPassword = Password });

    private Task<HttpResponseMessage> Login(string email, string password) =>
        app.Client().Send("POST", "/api/auth/login", new { email, password });

    [Fact]
    public async Task The_owner_can_invite_admins_agents_and_viewers_but_never_another_owner()
    {
        foreach (var role in new[] { "Admin", "Agent", "Viewer" })
            await (await Owner.Send("POST", "/api/users/invite", InviteBody(role))).ShouldBe(HttpStatusCode.OK);

        await (await Owner.Send("POST", "/api/users/invite", InviteBody("Owner"))).ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task An_admin_can_invite_agents_and_viewers_but_not_other_admins()
    {
        await (await Admin.Send("POST", "/api/users/invite", InviteBody("Agent"))).ShouldBe(HttpStatusCode.OK);
        await (await Admin.Send("POST", "/api/users/invite", InviteBody("Viewer"))).ShouldBe(HttpStatusCode.OK);
        await (await Admin.Send("POST", "/api/users/invite", InviteBody("Admin"))).ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Agents_and_viewers_cannot_invite()
    {
        foreach (var user in new[] { W.Agent1, W.ViewerA })
            await (await app.Client(user).Send("POST", "/api/users/invite", InviteBody("Agent"))).ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task An_email_can_only_be_invited_once()
    {
        var email = NewEmail();
        await (await Owner.Send("POST", "/api/users/invite", InviteBody("Agent", email))).ShouldBe(HttpStatusCode.OK);
        await (await Owner.Send("POST", "/api/users/invite", InviteBody("Agent", email))).ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task The_link_is_returned_when_whatsapp_cannot_carry_it()
    {
        var res = await Owner.Send("POST", "/api/users/invite", InviteBody("Agent"));
        await res.ShouldBe(HttpStatusCode.OK);

        var data = (await res.Json()).GetProperty("data");
        Assert.False(data.GetProperty("deliveredByWhatsApp").GetBoolean());
        Assert.Contains("/accept-invitation?token=", data.GetProperty("invitationLink").GetString());
    }

    [Fact]
    public async Task An_invited_person_can_accept_and_then_sign_in()
    {
        var email = NewEmail();
        var invite = await Owner.Send("POST", "/api/users/invite", InviteBody("Agent", email));
        await invite.ShouldBe(HttpStatusCode.OK);

        await (await Accept(TokenFrom(await invite.Json()))).ShouldBe(HttpStatusCode.OK);
        await (await Login(email, Password)).ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_new_link_replaces_the_old_one()
    {
        var first = await Owner.Send("POST", "/api/users/invite", InviteBody("Agent"));
        await first.ShouldBe(HttpStatusCode.OK);
        var firstJson = await first.Json();
        var userId = firstJson.GetProperty("data").GetProperty("userId").GetGuid();

        var again = await Owner.Send("POST", $"/api/users/{userId}/resend-invitation");
        await again.ShouldBe(HttpStatusCode.OK);

        Assert.NotEqual(HttpStatusCode.OK, (await Accept(TokenFrom(firstJson))).StatusCode);
        await (await Accept(TokenFrom(await again.Json()))).ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Deactivating_a_user_signs_them_out_everywhere_and_stops_sign_in()
    {
        var user = await NewUserAsync(UserRole.Agent, withPassword: true);
        await using (var db = app.NewDb())
        {
            db.RefreshTokens.Add(new RefreshToken
            {
                Token = Guid.NewGuid().ToString("N"),
                UserId = user.Id,
                CompanyId = user.CompanyId,
                ExpiresAt = DateTime.UtcNow.AddDays(30),
                CreatedByIp = "127.0.0.1"
            });
            await db.SaveChangesAsync();
        }

        await (await Admin.Send("PATCH", $"/api/users/{user.Id}/active", new { id = user.Id, isActive = false }))
            .ShouldBe(HttpStatusCode.OK);

        await using var check = app.NewDb();
        Assert.All(await check.RefreshTokens.Where(t => t.UserId == user.Id).ToListAsync(),
                   t => Assert.True(t.IsRevoked));
        Assert.NotEqual(HttpStatusCode.OK, (await Login(user.Email, Password)).StatusCode);
    }

    [Fact]
    public async Task An_admin_cannot_manage_other_admins_the_owner_or_themselves()
    {
        var otherAdmin = await NewUserAsync(UserRole.Admin);

        foreach (var target in new[] { otherAdmin.Id, W.OwnerA.Id, W.AdminA.Id })
            await (await Admin.Send("PATCH", $"/api/users/{target}/active", new { id = target, isActive = false }))
                .ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task An_admin_cannot_promote_someone_to_admin()
    {
        var agent = await NewUserAsync(UserRole.Agent);
        await (await Admin.Send("PUT", $"/api/users/{agent.Id}",
            new { id = agent.Id, fullName = "Promoted", phone = TestWorld.NextPhone(), role = "Admin" }))
            .ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task The_owner_can_edit_and_deactivate_admins()
    {
        var admin = await NewUserAsync(UserRole.Admin);

        await (await Owner.Send("PUT", $"/api/users/{admin.Id}",
            new { id = admin.Id, fullName = "Renamed", phone = TestWorld.NextPhone(), role = "Agent" }))
            .ShouldBe(HttpStatusCode.OK);
        await (await Owner.Send("PATCH", $"/api/users/{admin.Id}/active", new { id = admin.Id, isActive = false }))
            .ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Users_of_other_companies_cannot_be_reached()
    {
        await (await Admin.Send("PATCH", $"/api/users/{W.AgentB.Id}/active", new { id = W.AgentB.Id, isActive = false }))
            .ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Unlocking_lets_a_locked_account_sign_in_again()
    {
        var user = await NewUserAsync(UserRole.Agent, withPassword: true);
        await using (var db = app.NewDb())
            await db.Users.Where(u => u.Id == user.Id)
                .ExecuteUpdateAsync(s => s.SetProperty(u => u.LockedUntil, DateTime.UtcNow.AddMinutes(10)));

        Assert.NotEqual(HttpStatusCode.OK, (await Login(user.Email, Password)).StatusCode);

        await (await Admin.Send("PATCH", $"/api/users/{user.Id}/unlock")).ShouldBe(HttpStatusCode.OK);
        await (await Login(user.Email, Password)).ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task The_list_shows_a_pending_invitation_and_can_search_for_it()
    {
        var email = NewEmail();
        await (await Owner.Send("POST", "/api/users/invite", InviteBody("Agent", email))).ShouldBe(HttpStatusCode.OK);

        var res = await Owner.GetAsync($"/api/users?search={Uri.EscapeDataString(email)}");
        await res.ShouldBe(HttpStatusCode.OK);

        var item = Assert.Single((await res.Json()).GetProperty("data").GetProperty("items").EnumerateArray().ToList());
        Assert.False(item.GetProperty("isInvitationAccepted").GetBoolean());
    }
}

[Collection("api")]
public class CompanySettingsTests(TestApp app)
{
    [Fact]
    public async Task Admins_can_read_but_only_the_owner_can_change_company_details()
    {
        // a company of its own, so the shared test data is never renamed
        var company = TestWorld.NewCompany("Original name");
        var owner = TestWorld.NewUser(company, UserRole.Owner, "co");
        var admin = TestWorld.NewUser(company, UserRole.Admin, "ca");
        await using (var db = app.NewDb()) { db.AddRange(company, owner, admin); await db.SaveChangesAsync(); }

        var body = new { name = "New name", phone = "0500000001" };

        var read = await app.Client(admin).GetAsync("/api/company");
        await read.ShouldBe(HttpStatusCode.OK);
        Assert.Equal("Original name", (await read.Json()).GetProperty("data").GetProperty("name").GetString());

        await (await app.Client(admin).Send("PUT", "/api/company", body)).ShouldBe(HttpStatusCode.Forbidden);
        await (await app.Client(owner).Send("PUT", "/api/company", body)).ShouldBe(HttpStatusCode.OK);

        var after = await app.Client(owner).GetAsync("/api/company");
        Assert.Equal("New name", (await after.Json()).GetProperty("data").GetProperty("name").GetString());
    }

    [Fact]
    public async Task Everyone_sees_only_their_own_company_and_agents_and_viewers_see_none()
    {
        var w = app.World;

        var mine = await app.Client(w.AdminB).GetAsync("/api/company");
        Assert.Equal(w.CompanyB.Name, (await mine.Json()).GetProperty("data").GetProperty("name").GetString());

        foreach (var user in new[] { w.Agent1, w.ViewerA })
            await (await app.Client(user).GetAsync("/api/company")).ShouldBe(HttpStatusCode.Forbidden);
    }
}