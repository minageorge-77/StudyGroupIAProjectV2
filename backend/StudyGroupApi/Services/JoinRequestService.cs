using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;

namespace StudyGroupApi.Services;

public class JoinRequestService : IJoinRequestService
{
    private readonly AppDbContext _db;

    public JoinRequestService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<(bool Success, string Message)> RequestToJoinAsync(int groupId, int studentId)
    {
        var group = await _db.StudyGroups.FindAsync(groupId);

        if (group == null || group.Status != ApprovalStatus.Approved)
            return (false, "Group is not available.");

        var existingRequest = await _db.JoinRequests.AnyAsync(j =>
            j.StudentId == studentId &&
            j.StudyGroupId == groupId);

        if (existingRequest)
            return (false, "You already requested to join this group.");

        var approvedMembersCount = await _db.JoinRequests.CountAsync(j =>
            j.StudyGroupId == groupId &&
            j.Status == ApprovalStatus.Approved);

        if (approvedMembersCount >= group.MaximumMembers)
            return (false, "Group is already full.");

        var request = new JoinRequest
        {
            StudentId = studentId,
            StudyGroupId = groupId,
            Status = ApprovalStatus.Pending
        };

        _db.JoinRequests.Add(request);
        await _db.SaveChangesAsync();

        return (true, "Join request sent.");
    }

    public async Task<(bool Found, IEnumerable<object>? Requests)> GetGroupJoinRequestsAsync(
        int groupId, int creatorId)
    {
        var group = await _db.StudyGroups
            .FirstOrDefaultAsync(g => g.Id == groupId && g.CreatorId == creatorId);

        if (group == null) return (false, null);

        var requests = await _db.JoinRequests
            .Include(j => j.Student)
            .Where(j => j.StudyGroupId == groupId)
            .Select(j => new
            {
                j.Id,
                StudentName = j.Student!.FullName,
                StudentEmail = j.Student.Email,
                Status = j.Status.ToString(),
                j.CreatedAt
            } as object)
            .ToListAsync();

        return (true, requests);
    }

    public async Task<(bool Found, bool Allowed)> ApproveRequestAsync(int requestId, int creatorId)
    {
        var request = await _db.JoinRequests
            .Include(j => j.StudyGroup)
            .FirstOrDefaultAsync(j => j.Id == requestId);

        if (request == null) return (false, false);

        if (request.StudyGroup.CreatorId != creatorId) return (true, false);

        request.Status = ApprovalStatus.Approved;
        await _db.SaveChangesAsync();

        return (true, true);
    }

    public async Task<(bool Found, bool Allowed)> RejectRequestAsync(int requestId, int creatorId)
    {
        var request = await _db.JoinRequests
            .Include(j => j.StudyGroup)
            .FirstOrDefaultAsync(j => j.Id == requestId);

        if (request == null) return (false, false);

        if (request.StudyGroup.CreatorId != creatorId) return (true, false);

        request.Status = ApprovalStatus.Rejected;
        await _db.SaveChangesAsync();

        return (true, true);
    }
}
