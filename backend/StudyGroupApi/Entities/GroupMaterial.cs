using System.ComponentModel.DataAnnotations;

namespace StudyGroupApi.Entities
{
    public class GroupMaterial
    {
        public int Id { get; set; }

        [Required]
        public int StudyGroupId { get; set; }

        public StudyGroup StudyGroup { get; set; }

        [Required]
        public string Title { get; set; }

        public string FileUrl { get; set; }

        public string OriginalFileName { get; set; }

        public string StoredFileName { get; set; }

        public string ContentType { get; set; }

        public long FileSize { get; set; }

        public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

        public int UploadedByUserId { get; set; }

        public AppUser UploadedByUser { get; set; }
    }
}