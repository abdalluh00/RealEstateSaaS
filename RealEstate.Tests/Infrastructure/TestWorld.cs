using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Entities.Properties;
using RealEstate.Infrastructure.Persistence;

namespace RealEstate.Tests.Infrastructure;

// Two companies with just enough data to exercise every permission rule.
// Tests never modify these rows: whatever a test changes, it creates for itself.
public sealed class TestWorld
{
    public static readonly byte[] PhotoBytes = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46];
    public static readonly byte[] PdfBytes = "%PDF-1.4 test"u8.ToArray();

    private static int _counter;
    public static string NextPhone() => $"05{Interlocked.Increment(ref _counter):D8}";

    public Company CompanyA { get; private set; } = null!;
    public Company CompanyB { get; private set; } = null!;

    public User OwnerA { get; private set; } = null!;   // the Owner *role*, not a property owner
    public User AdminA { get; private set; } = null!;
    public User Agent1 { get; private set; } = null!;
    public User Agent2 { get; private set; } = null!;
    public User ViewerA { get; private set; } = null!;
    public User AdminB { get; private set; } = null!;
    public User AgentB { get; private set; } = null!;

    public Owner PropertyOwnerA { get; private set; } = null!;
    public Owner PropertyOwnerB { get; private set; } = null!;

    public Client ClientOfAgent1 { get; private set; } = null!;
    public Client ClientOfAgent2 { get; private set; } = null!;
    public Client UnassignedClient { get; private set; } = null!;
    public Client ClientB { get; private set; } = null!;

    public ApartmentProperty ApartmentA { get; private set; } = null!;  // available, for rent; owner, document and photo
    public ApartmentProperty RentedApartmentA { get; private set; } = null!;
    public ApartmentProperty ApartmentB { get; private set; } = null!;

    public Appointment AppointmentOfAgent1 { get; private set; } = null!;
    public Appointment AppointmentOfAgent2 { get; private set; } = null!;

    // ── Builders ─────────────────────────────────────────────────────────

    public static Company NewCompany(string name) => new()
    {
        Id = Guid.NewGuid(),
        Name = name,
        Phone = "0110000000",
        SubscriptionPlan = SubscriptionPlan.Pro,
        SubscriptionExpiry = DateTime.UtcNow.AddYears(1),
        IsActive = true
    };

    public static User NewUser(Company company, UserRole role, string tag) => new()
    {
        Id = Guid.NewGuid(),
        FullName = $"{role} {tag}",
        Email = $"{role}.{tag}@tests.local".ToLowerInvariant(),
        Phone = "0500000000",
        PasswordHash = "not-used",
        Role = role,
        CompanyId = company.Id,
        IsActive = true,
        IsInvitationAccepted = true
    };

    public static Owner NewOwner(Company company) => new()
    {
        Id = Guid.NewGuid(),
        FullName = "Property owner",
        Phone = NextPhone(),
        OwnerType = OwnerType.Individual,
        CompanyId = company.Id,
        IsActive = true
    };

    public static Client NewClient(Company company, User? agent) => new()
    {
        Id = Guid.NewGuid(),
        FullName = "Client",
        Phone = NextPhone(),
        LeadStatus = LeadStatus.Lead,
        AssignedAgentId = agent?.Id,
        CompanyId = company.Id,
        IsActive = true
    };

    public static ApartmentProperty NewApartment(
        Company company, Owner? owner, User? agent,
        PropertyStatus status = PropertyStatus.Available,
        PropertyPurpose purpose = PropertyPurpose.ForRent) => new()
        {
            Id = Guid.NewGuid(),
            PropertyCode = "T-" + Guid.NewGuid().ToString("N")[..10],
            Type = PropertyType.Apartment,
            Title = "Test apartment",
            Purpose = purpose,
            PropertyStatus = status,
            Price = 24000m,
            Area = 120m,
            City = "Riyadh",
            District = "Olaya",
            Bedrooms = 2,
            Bathrooms = 1,
            CompanyId = company.Id,
            OwnerId = owner?.Id,
            AgentId = agent?.Id
        };

    public static Appointment NewAppointment(User agent, Client client, ApartmentProperty property) => new()
    {
        Id = Guid.NewGuid(),
        ScheduledAt = DateTime.UtcNow.AddDays(2),
        DurationMinutes = 30,
        Status = AppointmentStatus.Pending,
        PropertyId = property.Id,
        ClientId = client.Id,
        AgentId = agent.Id,
        CompanyId = agent.CompanyId
    };

    // ── Seed ─────────────────────────────────────────────────────────────

    public static async Task<TestWorld> SeedAsync(AppDbContext db, string storageRoot)
    {
        var w = new TestWorld
        {
            CompanyA = NewCompany("Company A"),
            CompanyB = NewCompany("Company B")
        };

        w.OwnerA = NewUser(w.CompanyA, UserRole.Owner, "a");
        w.AdminA = NewUser(w.CompanyA, UserRole.Admin, "a");
        w.Agent1 = NewUser(w.CompanyA, UserRole.Agent, "a1");
        w.Agent2 = NewUser(w.CompanyA, UserRole.Agent, "a2");
        w.ViewerA = NewUser(w.CompanyA, UserRole.Viewer, "a");
        w.AdminB = NewUser(w.CompanyB, UserRole.Admin, "b");
        w.AgentB = NewUser(w.CompanyB, UserRole.Agent, "b");

        w.PropertyOwnerA = NewOwner(w.CompanyA);
        w.PropertyOwnerB = NewOwner(w.CompanyB);

        w.ClientOfAgent1 = NewClient(w.CompanyA, w.Agent1);
        w.ClientOfAgent2 = NewClient(w.CompanyA, w.Agent2);
        w.UnassignedClient = NewClient(w.CompanyA, null);
        w.ClientB = NewClient(w.CompanyB, w.AgentB);

        w.ApartmentA = NewApartment(w.CompanyA, w.PropertyOwnerA, w.Agent1);
        w.RentedApartmentA = NewApartment(w.CompanyA, null, null, PropertyStatus.Rented);
        w.ApartmentB = NewApartment(w.CompanyB, w.PropertyOwnerB, w.AgentB);

        w.AppointmentOfAgent1 = NewAppointment(w.Agent1, w.ClientOfAgent1, w.ApartmentA);
        w.AppointmentOfAgent2 = NewAppointment(w.Agent2, w.ClientOfAgent2, w.ApartmentA);

        db.AddRange(w.CompanyA, w.CompanyB);
        db.AddRange(w.OwnerA, w.AdminA, w.Agent1, w.Agent2, w.ViewerA, w.AdminB, w.AgentB);
        db.AddRange(w.PropertyOwnerA, w.PropertyOwnerB);
        db.AddRange(w.ClientOfAgent1, w.ClientOfAgent2, w.UnassignedClient, w.ClientB);
        db.AddRange(w.ApartmentA, w.RentedApartmentA, w.ApartmentB);
        db.AddRange(w.AppointmentOfAgent1, w.AppointmentOfAgent2);

        db.PropertyDocuments.Add(new PropertyDocument
        {
            Id = Guid.NewGuid(),
            DocumentType = PropertyDocumentType.TitleDeed,
            DocumentName = "Title Deed",
            FileUrl = $"/api/files/properties/{w.ApartmentA.Id}/documents/title-deed.pdf",
            PropertyId = w.ApartmentA.Id,
            CompanyId = w.CompanyA.Id
        });
        db.PropertyMedias.Add(new PropertyMedia
        {
            Id = Guid.NewGuid(),
            MediaType = MediaType.Image,
            IsCover = true,
            MediaUrl = $"/api/files/properties/{w.ApartmentA.Id}/media/photo.jpg",
            PropertyId = w.ApartmentA.Id,
            CompanyId = w.CompanyA.Id
        });

        await db.SaveChangesAsync();

        WriteFile(storageRoot, $"properties/{w.ApartmentA.Id}/media/photo.jpg", PhotoBytes);
        WriteFile(storageRoot, $"properties/{w.ApartmentA.Id}/documents/deed.pdf", PdfBytes);
        return w;
    }

    private static void WriteFile(string root, string relative, byte[] bytes)
    {
        var path = Path.Combine(root, relative.Replace('/', Path.DirectorySeparatorChar));
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllBytes(path, bytes);
    }
}