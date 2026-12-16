using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit.Sdk;

namespace RealEstate.Tests.Infrastructure;

public static class HttpExtensions
{
    // on failure the response body is part of the message, so a 400 explains itself
    public static async Task ShouldBe(this HttpResponseMessage response, HttpStatusCode expected)
    {
        if (response.StatusCode == expected) return;
        var body = await response.Content.ReadAsStringAsync();
        throw new XunitException(
            $"Expected {(int)expected} {expected} but got {(int)response.StatusCode} {response.StatusCode}.\n{body}");
    }

    public static Task<HttpResponseMessage> Send(
        this HttpClient client, string method, string url, object? body = null)
    {
        var request = new HttpRequestMessage(new HttpMethod(method), url);
        if (body is not null) request.Content = JsonContent.Create(body);
        return client.SendAsync(request);
    }

    public static async Task<JsonElement> Json(this HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>();

    // ids of a paged list: data.items[].id
    public static async Task<List<Guid>> ItemIds(this HttpResponseMessage response) =>
        (await response.Json()).GetProperty("data").GetProperty("items").EnumerateArray()
            .Select(i => i.GetProperty("id").GetGuid()).ToList();

    // the id a create endpoint returns in data
    public static async Task<Guid> CreatedId(this HttpResponseMessage response) =>
        Guid.Parse((await response.Json()).GetProperty("data").GetString()!);
}

// Request bodies that pass validation, so a test reaches the rule it is actually about
public static class Bodies
{
    private static int _slot;

    // a day nobody else uses, so appointments in different tests never clash
    public static DateTime FreeSlot(int hour = 10) =>
        DateTime.UtcNow.Date.AddDays(30 + Interlocked.Increment(ref _slot)).AddHours(hour);

    public static object Apartment(Guid? ownerId = null, Guid? agentId = null) => new
    {
        title = "Test apartment",
        purpose = "ForRent",
        price = 24000m,
        area = 120m,
        city = "Riyadh",
        district = "Olaya",
        bedrooms = 2,
        bathrooms = 1,
        ownerId,
        agentId
    };

    public static object Booking(Guid property, Guid client, Guid agent, DateTime at, int minutes = 30) => new
    {
        propertyId = property,
        clientId = client,
        agentId = agent,
        scheduledAt = at,
        durationMinutes = minutes
    };

    public static object RentContract(
        Guid property, Guid client, Guid agent, decimal amount = 12000m, string cycle = "Monthly") => new
        {
            propertyId = property,
            clientId = client,
            agentId = agent,
            contractType = "Rent",
            amount,
            paymentCycle = cycle,
            commissionType = "Percentage",
            commission = 2.5m,
            startDate = DateTime.UtcNow.Date,
            endDate = DateTime.UtcNow.Date.AddYears(1)
        };

    public static object Cheque(
    Guid contractId,
    string number = "CHQ-TEST-001",
    string bank = "Test Bank",
    decimal amount = 12000m,
    DateTime? dueDate = null,
    int order = 1,
    Guid? paymentId = null,
    string? notes = null) => new
    {
        chequeNumber = number,
        bankName = bank,
        amount,
        dueDate = dueDate ?? DateTime.UtcNow.Date.AddDays(30),
        chequeOrder = order,
        contractId,
        paymentId,
        notes
    };
}