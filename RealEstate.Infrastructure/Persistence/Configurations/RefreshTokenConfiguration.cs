using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RealEstate.Domain.Entities;

namespace RealEstate.Infrastructure.Persistence.Configurations
{
    public class RefreshTokenConfiguration
        : IEntityTypeConfiguration<RefreshToken>
    {
        public void Configure(EntityTypeBuilder<RefreshToken> builder)
        {
            builder.ToTable("RefreshTokens");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.Token)
                   .IsRequired()
                   .HasMaxLength(200);

            builder.Property(x => x.CreatedByIp)
                   .IsRequired()
                   .HasMaxLength(50);

            builder.Property(x => x.UserAgent)
                   .HasMaxLength(500);

            builder.Property(x => x.RevokedReason)
                   .HasMaxLength(100);

            builder.Property(x => x.ReplacedByToken)
                   .HasMaxLength(200);

            // ── Relations ─────────────────────────────
            builder.HasOne(x => x.User)
                   .WithMany()
                   .HasForeignKey(x => x.UserId)
                   .OnDelete(DeleteBehavior.Cascade);

            // ── Indexes ───────────────────────────────
            builder.HasIndex(x => x.Token).IsUnique();
            builder.HasIndex(x => x.UserId);
            builder.HasIndex(x => x.CompanyId);
            builder.HasIndex(x => x.IsRevoked);
            builder.HasIndex(x => x.ExpiresAt);

            // ── Composite ─────────────────────────────
            builder.HasIndex(x => new { x.UserId, x.IsRevoked });
            builder.HasIndex(x => new { x.UserId, x.ExpiresAt });
        }
    }
}