using StudyGroupApi.Enums;

namespace StudyGroupApi.DTOs
{
    public class UpdateStudyGroupDto
    {
        public string Subject { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public int MaximumMembers { get; set; }

        public MeetingType MeetingType { get; set; }

        public string? Location { get; set; }

        public DateTime MeetingSchedule { get; set; }
    }
}
