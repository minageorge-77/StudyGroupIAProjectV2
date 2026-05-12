namespace StudyGroupApi.Entities
{
    public class GroupMaterial
    {
        public int Id { get; set; }

        public int StudyGroupId { get; set; }

        public StudyGroup StudyGroup { get; set; } = null!;

        public int UploadedByUserId { get; set; }

        public AppUser UploadedByUser { get; set; } = null!;

        public string Title { get; set; } = string.Empty;

        public string FileUrl { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
