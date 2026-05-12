using StudyGroupApi.Enums;

namespace StudyGroupApi.Entities
{
    public class StudyGroup
    {
        public int Id { get; set; }

        public int CreatorId { get; set; }

        public AppUser Creator { get; set; } = null!;

        public string Subject { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public int MaximumMembers { get; set; }

        public MeetingType MeetingType { get; set; }

        public string? Location { get; set; }

        public DateTime MeetingSchedule { get; set; }

        public ApprovalStatus Status { get; set; } = ApprovalStatus.Pending;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<JoinRequest> JoinRequests { get; set; } = new List<JoinRequest>();

        public ICollection<GroupMaterial> Materials { get; set; } = new List<GroupMaterial>();

        public ICollection<DiscussionMessage> Messages { get; set; } = new List<DiscussionMessage>();
    }
}
