using StudyGroupApi.DTOs;

namespace StudyGroupApi.Services;

public interface IGroupService
{
    Task<IEnumerable<object>> GetApprovedGroupsAsync(string? subject, string? location, DateTime? meetingTime);
    Task<IEnumerable<object>> GetMyGroupsAsync(int creatorId);
    Task CreateGroupAsync(int creatorId, CreateStudyGroupDto dto);
    Task<bool> UpdateGroupAsync(int id, int creatorId, UpdateStudyGroupDto dto);
    Task<bool> DeleteGroupAsync(int id, int creatorId);
    Task<(bool Found, bool Allowed, object? Roster)> GetGroupMemberRosterAsync(int id, int userId, bool isAdmin);
}
