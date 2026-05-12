using Microsoft.AspNetCore.Identity.Data;
using StudyGroupApi.Enums;

namespace StudyGroupApi.Entities
{
    public class AppUser
    {
        public int Id { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public string PasswordHash { get; set; } = string.Empty;

        public UserRole Role { get; set; }

        public bool IsApproved { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<StudyGroup> CreatedGroups { get; set; } = new List<StudyGroup>();

        public ICollection<JoinRequest> JoinRequests { get; set; } = new List<JoinRequest>();

        public ICollection<GroupMaterial> Materials { get; set; } = new List<GroupMaterial>();

        public ICollection<DiscussionMessage> Messages { get; set; } = new List<DiscussionMessage>();
    }
}
