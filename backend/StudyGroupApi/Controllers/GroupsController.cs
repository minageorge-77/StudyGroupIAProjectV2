using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Enums;
using StudyGroupApi.Services;

// ✅ FIX: alias to avoid namespace conflict
using StudyGroupEntity = StudyGroupApi.Entities.StudyGroup;

namespace StudyGroupApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GroupsController : ControllerBase
{
    private readonly AppDbContext _db;

    public GroupsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetApprovedGroups(
        string? subject,
        string? location,
        DateTime? meetingTime)
    {
        var query = _db.StudyGroups
            .Include(g => g.Creator)
            .Where(g => g.Status == ApprovalStatus.Approved)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(subject))
        {
            query = query.Where(g => g.Subject.ToLower().Contains(subject.ToLower()));
        }

        if (!string.IsNullOrWhiteSpace(location))
        {
            query = query.Where(g => g.Location != null &&
                                     g.Location.ToLower().Contains(location.ToLower()));
        }

        if (meetingTime.HasValue)
        {
            query = query.Where(g => g.MeetingSchedule.Date == meetingTime.Value.Date);
        }

        var groups = await query
            .Select(g => new
            {
                g.Id,
                CreatorName = g.Creator.FullName,
                g.Subject,
                g.Description,
                g.MaximumMembers,
                MeetingType = g.MeetingType.ToString(),
                g.Location,
                g.MeetingSchedule,
                Status = g.Status.ToString()
            })
            .ToListAsync();

        return Ok(groups);
    }

    [HttpGet("my")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> GetMyGroups()
    {
        var creatorId = UserHelper.GetUserId(User);

        var groups = await _db.StudyGroups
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
            })
            .ToListAsync();

        return Ok(groups);
    }

    [HttpPost]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> CreateGroup(CreateStudyGroupDto dto)
    {
        var creatorId = UserHelper.GetUserId(User);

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

        return Ok("Study group created. Waiting for admin approval.");
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> UpdateGroup(int id, UpdateStudyGroupDto dto)
    {
        var creatorId = UserHelper.GetUserId(User);

        var group = await _db.StudyGroups
            .FirstOrDefaultAsync(g => g.Id == id && g.CreatorId == creatorId);

        if (group == null)
        {
            return NotFound("Group not found.");
        }

        group.Subject = dto.Subject;
        group.Description = dto.Description;
        group.MaximumMembers = dto.MaximumMembers;
        group.MeetingType = dto.MeetingType;
        group.Location = dto.Location;
        group.MeetingSchedule = dto.MeetingSchedule;
        group.Status = ApprovalStatus.Pending;

        await _db.SaveChangesAsync();

        return Ok("Group updated. Waiting for admin approval again.");
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> DeleteGroup(int id)
    {
        var creatorId = UserHelper.GetUserId(User);

        var group = await _db.StudyGroups
            .FirstOrDefaultAsync(g => g.Id == id && g.CreatorId == creatorId);

        if (group == null)
        {
            return NotFound("Group not found.");
        }

        _db.StudyGroups.Remove(group);
        await _db.SaveChangesAsync();

        return Ok("Group deleted successfully.");
    }
}