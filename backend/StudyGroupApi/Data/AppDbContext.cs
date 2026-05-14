using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;

namespace StudyGroupApi.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<AppUser> Users => Set<AppUser>();

        // ✅ FIXED: avoid namespace/type conflict explicitly
        public DbSet<StudyGroupApi.Entities.StudyGroup> StudyGroups
            => Set<StudyGroupApi.Entities.StudyGroup>();

        public DbSet<JoinRequest> JoinRequests => Set<JoinRequest>();

        public DbSet<GroupMaterial> GroupMaterials => Set<GroupMaterial>();

        public DbSet<DiscussionMessage> DiscussionMessages => Set<DiscussionMessage>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<AppUser>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<AppUser>()
                .Property(u => u.Role)
                .HasConversion<string>();

            modelBuilder.Entity<StudyGroupApi.Entities.StudyGroup>()
                .Property(g => g.MeetingType)
                .HasConversion<string>();

            modelBuilder.Entity<StudyGroupApi.Entities.StudyGroup>()
                .Property(g => g.Status)
                .HasConversion<string>();

            modelBuilder.Entity<JoinRequest>()
                .Property(j => j.Status)
                .HasConversion<string>();

            modelBuilder.Entity<StudyGroupApi.Entities.StudyGroup>()
                .HasOne(g => g.Creator)
                .WithMany(u => u.CreatedGroups)
                .HasForeignKey(g => g.CreatorId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<JoinRequest>()
                .HasOne(j => j.Student)
                .WithMany(u => u.JoinRequests)
                .HasForeignKey(j => j.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<JoinRequest>()
                .HasOne(j => j.StudyGroup)
                .WithMany(g => g.JoinRequests)
                .HasForeignKey(j => j.StudyGroupId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<GroupMaterial>()
                .HasOne(m => m.UploadedByUser)
                .WithMany(u => u.Materials)
                .HasForeignKey(m => m.UploadedByUserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<GroupMaterial>()
                .HasOne(m => m.StudyGroup)
                .WithMany(g => g.Materials)
                .HasForeignKey(m => m.StudyGroupId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<DiscussionMessage>()
                .HasOne(m => m.User)
                .WithMany(u => u.Messages)
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DiscussionMessage>()
                .HasOne(m => m.StudyGroup)
                .WithMany(g => g.Messages)
                .HasForeignKey(m => m.StudyGroupId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AppUser>().HasData(new AppUser
            {
                Id = 1,
                FullName = "Site Admin",
                Email = "admin@study.com",
                PasswordHash = "AQAAAAIAAYagAAAAEExampleSeedPasswordHash",
                Role = UserRole.Admin,
                IsApproved = true,
                CreatedAt = new DateTime(2026, 1, 1)
            });
        }
    }
}