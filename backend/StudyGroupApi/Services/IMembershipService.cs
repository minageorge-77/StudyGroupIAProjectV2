namespace StudyGroupApi.Services;

public interface IMembershipService
{
    Task<bool> IsGroupMemberAsync(int groupId, int userId);
}
