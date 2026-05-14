namespace StudyGroupApi.Entities
{
    public class DiscussionMessage
    {
        public int Id { get; set; }

        public int StudyGroupId { get; set; }

        public StudyGroup StudyGroup { get; set; } = null!;

        public int UserId { get; set; }

        public AppUser User { get; set; } = null!;

        public string Content { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
