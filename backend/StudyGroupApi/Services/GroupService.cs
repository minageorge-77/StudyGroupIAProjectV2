using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Enums;

// alias to avoid namespace conflict
using StudyGroupEntity = StudyGroupApi.Entities.StudyGroup;

namespace StudyGroupApi.Services;

public class GroupService : IGroupService
{
    private readonly AppDbContext _db;
    private readonly IMembershipService _membership;

    public GroupService(AppDbContext db, IMembershipService membership)
    {
        _db = db;
        _membership = membership;
    }

    public async Task<IEnumerable<object>> GetApprovedGroupsAsync(
        string? subject, string? location, DateTime? meetingTime)
    {
        var query = _db.StudyGroups
            .Include(g => g.Creator)
            .Where(g => g.Status == ApprovalStatus.Approved)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(subject))
            query = query.Where(g => g.Subject.ToLower().Contains(subject.ToLower()));

        if (!string.IsNullOrWhiteSpace(location))
            query = query.Where(g => g.Location != null &&
                                     g.Location.ToLower().Contains(location.ToLower()));

        if (meetingTime.HasValue)
            query = query.Where(g => g.MeetingSchedule.Date == meetingTime.Value.Date);

        return await query
            .Select(g => new
            {
                g.Id,
                CreatorName = g.Creator.FullName,
                CreatorEmail = g.Creator.Email,
                g.Subject,
                g.Description,
                g.MaximumMembers,
                MeetingType = g.MeetingType.ToString(),
                g.Location,
                g.MeetingSchedule,
                Status = g.Status.ToString()
            } as object)
            .ToListAsync();
    }

    public async Task<IEnumerable<object>> GetMyGroupsAsync(int creatorId)
    {
        return await _db.StudyGroups
            .Where(g => g.CreatorId == creatorId)
            .Select(g => new
            {
                g.Id,
                g.Subject,
                g.Description,
                g.MaximumMembers,
                MeetingType = g.MeetingType.ToString(),
                g.Location,
                g.MeetingSchedule,
                Status = g.Status.ToString()
            } as object)
            .ToListAsync();
    }

    public async Task CreateGroupAsync(int creatorId, CreateStudyGroupDto dto)
    {
        var group = new StudyGroupEntity
        {
            CreatorId = creatorId,
            Subject = dto.Subject,
            Description = dto.Description,
            MaximumMembers = dto.MaximumMembers,
            MeetingType = dto.MeetingType,
            Location = dto.Location,
            MeetingSchedule = dto.MeetingSchedule,
            Status = ApprovalStatus.Pending
        };

        _db.StudyGroups.Add(group);
        await _db.SaveChangesAsync();
    }

    public async Task<bool> UpdateGroupAsync(int id, int creatorId, UpdateStudyGroupDto dto)
    {
        var group = await _db.StudyGroups
            .FirstOrDefaultAsync(g => g.Id == id && g.CreatorId == creatorId);

        if (group == null) return false;

        group.Subject = dto.Subject;
        group.Description = dto.Description;
        group.MaximumMembers = dto.MaximumMembers;
        group.MeetingType = dto.MeetingType;
        group.Location = dto.Location;
        group.MeetingSchedule = dto.MeetingSchedule;
        group.Status = ApprovalStatus.Pending;

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteGroupAsync(int id, int creatorId)
    {
        var group = await _db.StudyGroups
            .FirstOrDefaultAsync(g => g.Id == id && g.CreatorId == creatorId);

        if (group == null) return false;

        _db.StudyGroups.Remove(group);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<(bool Found, bool Allowed, object? Roster)> GetGroupMemberRosterAsync(
        int id, int userId, bool isAdmin)
    {
        if (!isAdmin && !await _membership.IsGroupMemberAsync(id, userId))
            return (true, false, null);

        var group = await _db.StudyGroups
            .Include(g => g.Creator)
            .FirstOrDefaultAsync(g => g.Id == id);

        if (group == null) return (false, true, null);

        var students = await _db.JoinRequests
            .Include(j => j.Student)
            .Where(j => j.StudyGroupId == id && j.Status == ApprovalStatus.Approved)
            .Select(j => new
            {
                Name = j.Student!.FullName,
                Email = j.Student.Email
            } as object)
            .ToListAsync();

        var roster = new
        {
            group.Id,
            group.Subject,
            group.Description,
            group.MaximumMembers,
            MeetingType = group.MeetingType.ToString(),
            group.Location,
            group.MeetingSchedule,
            Status = group.Status.ToString(),
            CreatorName = group.Creator!.FullName,
            CreatorEmail = group.Creator.Email,
            StudentMembers = students,
            TotalMemberCount = 1 + students.Count
        };

        return (true, true, roster);
    }
}
