
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RealEstate.Application.Features.Cheques.Commands.CreateCheque;
using RealEstate.Domain.Common.Enums;
using RealEstate.Tests.Infrastructure;
using System.Net;
using Xunit;

namespace RealEstate.Tests;

[Collection("api")]
public class CreateChequeTests(TestApp app)
{
    private TestWorld W => app.World;
    private HttpClient Admin => app.Client(W.AdminA);

    private async Task<Guid> CreateRentContractAsync()
    {
        var apartment = await app.NewApartmentAsync(W.CompanyA);

        var response = await Admin.Send(
            "POST",
            "/api/contracts",
            Bodies.RentContract(
                apartment.Id,
                W.ClientOfAgent1.Id,
                W.Agent1.Id,
                12000m,
                "Quarterly"));

        await response.ShouldBe(HttpStatusCode.OK);

        return await response.CreatedId();
    }

    [Fact]
    public async Task Admin_can_create_a_cheque()
    {
        var contractId = await CreateRentContractAsync();

        var request = Bodies.Cheque(
            contractId,
            number: "CHQ-CREATE-001",
            bank: "Test Bank",
            amount: 12000m,
            order: 1);

        var response = await Admin.Send(
            "POST",
            "/api/cheques",
            request);

        await response.ShouldBe(HttpStatusCode.OK);

        var chequeId = await response.CreatedId();

        await using var db = app.NewDb();

        var cheque = await db.Cheques
            .SingleAsync(c => c.Id == chequeId);

        Assert.Equal(contractId, cheque.ContractId);
        Assert.Equal(W.CompanyA.Id, cheque.CompanyId);
        Assert.Equal("CHQ-CREATE-001", cheque.ChequeNumber);
        Assert.Equal("Test Bank", cheque.BankName);
        Assert.Equal(12000m, cheque.Amount);
        Assert.Equal(1, cheque.ChequeOrder);
        Assert.Equal(ChequeStatus.Pending, cheque.Status);
        Assert.Null(cheque.PaymentId);
    }

    [Fact]
    public async Task Creating_a_cheque_with_zero_amount_is_rejected()
    {
        var contractId = await CreateRentContractAsync();

        var request = Bodies.Cheque(
            contractId,
            amount: 0m);

        await (await Admin.Send(
            "POST",
            "/api/cheques",
            request))
            .ShouldBe(HttpStatusCode.BadRequest);

        await using var db = app.NewDb();

        Assert.False(await db.Cheques.AnyAsync(
            c => c.ContractId == contractId));
    }

    [Fact]
    public async Task Creating_two_cheques_with_the_same_number_and_bank_is_rejected()
    {
        var contractId = await CreateRentContractAsync();

        var first = await Admin.Send(
            "POST",
            "/api/cheques",
            Bodies.Cheque(
                contractId,
                number: "CHQ-DUPLICATE-001",
                bank: "Test Bank"));

        await first.ShouldBe(HttpStatusCode.OK);

        var second = await Admin.Send(
            "POST",
            "/api/cheques",
            Bodies.Cheque(
                contractId,
                number: "CHQ-DUPLICATE-001",
                bank: "Test Bank",
                order: 2));

        await second.ShouldBe(HttpStatusCode.Conflict);

        await using var db = app.NewDb();

        Assert.Equal(
            1,
            await db.Cheques.CountAsync(
                c => c.ContractId == contractId));
    }

}
