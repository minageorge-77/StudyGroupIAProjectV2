using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.Enums;

namespace StudyGroupApi.Services;

public class MembershipService : IMembershipService
{
    private readonly AppDbContext _db;

    public MembershipService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<bool> IsGroupMemberAsync(int groupId, int userId)
    {
        var isCreator = await _db.StudyGroups.AnyAsync(g =>
            g.Id == groupId &&
            g.CreatorId == userId);

        var isApprovedStudent = await _db.JoinRequests.AnyAsync(j =>
            j.StudyGroupId == groupId &&
            j.StudentId == userId &&
            j.Status == ApprovalStatus.Approved);

        return isCreator || isApprovedStudent;
    }
}
