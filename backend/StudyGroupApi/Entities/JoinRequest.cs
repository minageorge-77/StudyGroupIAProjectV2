using StudyGroupApi.Enums;

namespace StudyGroupApi.Entities
{
    public class JoinRequest
    {
        public int Id { get; set; }

        public int StudentId { get; set; }

        public AppUser Student { get; set; } = null!;

        public int StudyGroupId { get; set; }

        public StudyGroup StudyGroup { get; set; } = null!;

        public ApprovalStatus Status { get; set; } = ApprovalStatus.Pending;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
