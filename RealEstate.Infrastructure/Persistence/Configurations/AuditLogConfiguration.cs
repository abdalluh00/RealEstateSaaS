using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RealEstate.Domain.Entities;


namespace RealEstate.Infrastructure.Persistence.Configurations
{
    // Infrastructure/Persistence/Configurations/AuditLogConfiguration.cs
    public class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
    {
        public void Configure(EntityTypeBuilder<AuditLog> builder)
        {
            builder.ToTable("AuditLogs");
            builder.HasKey(x => x.Id);

            builder.Property(x => x.Action).IsRequired().HasMaxLength(100);
            builder.Property(x => x.Outcome).HasConversion<string>().HasMaxLength(20);
            builder.Property(x => x.UserRole).HasMaxLength(20);
            builder.Property(x => x.Subject).HasMaxLength(200);
            builder.Property(x => x.Error).HasMaxLength(200);
            builder.Property(x => x.IpAddress).HasMaxLength(64);
            builder.Property(x => x.UserAgent).HasMaxLength(300);

            // no foreign keys: entries must outlive users and companies

            builder.HasIndex(x => new { x.CompanyId, x.OccurredAt });
            builder.HasIndex(x => new { x.UserId, x.OccurredAt });
        }
    }
}
