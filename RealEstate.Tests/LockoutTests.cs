using System.Net;
using Microsoft.EntityFrameworkCore;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Shared.Helpers;
using RealEstate.Tests.Infrastructure;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class LockoutTests(TestApp app)
{
    private const string Password = "Correct#1234";

    // seeded users have no real password, so these tests make their own
    private async Task<User> NewLoginUserAsync()
    {
        var user = TestWorld.NewUser(app.World.CompanyA, UserRole.Agent, Guid.NewGuid().ToString("N")[..8]);
        user.PasswordHash = PasswordHelper.Hash(Password);
        await using var db = app.NewDb();
        db.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private Task<HttpResponseMessage> Login(string email, string password) =>
        app.Client().Send("POST", "/api/auth/login", new { email, password });

    private async Task<User> Reload(Guid id)
    {
        await using var db = app.NewDb();
        return await db.Users.AsNoTracking().SingleAsync(u => u.Id == id);
    }

    private async Task LockOut(User user)
    {
        for (var i = 0; i < 5; i++)
            await (await Login(user.Email, "wrong-password")).ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Five_wrong_passwords_lock_the_account_and_the_right_password_is_then_refused()
    {
        var user = await NewLoginUserAsync();
        await LockOut(user);

        Assert.True((await Reload(user.Id)).LockedUntil > DateTime.UtcNow);
        await (await Login(user.Email, Password)).ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task The_account_works_again_once_the_lock_has_expired()
    {
        var user = await NewLoginUserAsync();
        await LockOut(user);

        // wind the clock back instead of waiting fifteen minutes
        await using (var db = app.NewDb())
            await db.Users.Where(u => u.Id == user.Id)
                .ExecuteUpdateAsync(s => s.SetProperty(u => u.LockedUntil, DateTime.UtcNow.AddMinutes(-1)));

        await (await Login(user.Email, Password)).ShouldBe(HttpStatusCode.OK);

        var after = await Reload(user.Id);
        Assert.Equal(0, after.FailedLoginAttempts);
        Assert.Null(after.LockedUntil);
    }

    [Fact]
    public async Task Guesses_during_a_lock_do_not_extend_it()
    {
        var user = await NewLoginUserAsync();
        await LockOut(user);
        var before = (await Reload(user.Id)).LockedUntil;

        await Login(user.Email, "another-wrong-guess");

        Assert.Equal(before, (await Reload(user.Id)).LockedUntil);
    }

    [Fact]
    public async Task A_correct_login_clears_earlier_failures()
    {
        var user = await NewLoginUserAsync();
        for (var i = 0; i < 3; i++) await Login(user.Email, "wrong-password");
        Assert.Equal(3, (await Reload(user.Id)).FailedLoginAttempts);

        await (await Login(user.Email, Password)).ShouldBe(HttpStatusCode.OK);
        Assert.Equal(0, (await Reload(user.Id)).FailedLoginAttempts);
    }

    [Fact]
    public async Task A_wrong_password_and_an_unknown_email_get_the_same_answer()
    {
        var user = await NewLoginUserAsync();
        var wrong = await Login(user.Email, "nope-nope-nope");
        var unknown = await Login("nobody@tests.local", "nope-nope-nope");

        Assert.Equal(wrong.StatusCode, unknown.StatusCode);
        Assert.Equal(await wrong.Content.ReadAsStringAsync(), await unknown.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Resetting_the_password_unlocks_the_account_and_signs_out_other_sessions()
    {
        var user = await NewLoginUserAsync();
        var resetToken = Guid.NewGuid().ToString("N");

        await using (var db = app.NewDb())
        {
            await db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s
                .SetProperty(u => u.PasswordResetToken, resetToken)
                .SetProperty(u => u.PasswordResetExpiry, DateTime.UtcNow.AddHours(1))
                .SetProperty(u => u.LockedUntil, DateTime.UtcNow.AddMinutes(10)));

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

        await (await app.Client().Send("POST", "/api/auth/change-password",
            new { token = resetToken, newPassword = "Brand#New5678", confirmPassword = "Brand#New5678" }))
            .ShouldBe(HttpStatusCode.OK);

        Assert.Null((await Reload(user.Id)).LockedUntil);

        await using (var check = app.NewDb())
            Assert.All(await check.RefreshTokens.Where(t => t.UserId == user.Id).ToListAsync(),
                       t => Assert.True(t.IsRevoked));

        await (await Login(user.Email, "Brand#New5678")).ShouldBe(HttpStatusCode.OK);
    }
}