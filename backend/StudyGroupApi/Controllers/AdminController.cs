using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.Enums;

namespace StudyGroup.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("pending-creators")]
    public async Task<IActionResult> GetPendingCreators()
    {
        var creators = await _db.Users
            .Where(u => u.Role == UserRole.GroupCreator && !u.IsApproved)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                Role = u.Role.ToString(),
                u.CreatedAt
            })
            .ToListAsync();

        return Ok(creators);
    }

    [HttpPost("creators/{id}/approve")]
    public async Task<IActionResult> ApproveCreator(int id)
    {
        var creator = await _db.Users.FindAsync(id);

        if (creator == null || creator.Role != UserRole.GroupCreator)
        {
            return NotFound("Group Creator not found.");
        }

        creator.IsApproved = true;
        await _db.SaveChangesAsync();

        return Ok("Group Creator approved.");
    }

    [HttpPost("creators/{id}/reject")]
    public async Task<IActionResult> RejectCreator(int id)
    {
        var creator = await _db.Users.FindAsync(id);

        if (creator == null || creator.Role != UserRole.GroupCreator)
        {
            return NotFound("Group Creator not found.");
        }

        _db.Users.Remove(creator);
        await _db.SaveChangesAsync();

        return Ok("Group Creator rejected and deleted.");
    }

    [HttpGet("pending-groups")]
    public async Task<IActionResult> GetPendingGroups()
    {
        var groups = await _db.StudyGroups
            .Include(g => g.Creator)
            .Where(g => g.Status == ApprovalStatus.Pending)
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
                Status = g.Status.ToString(),
                ApprovedMemberCount = g.JoinRequests.Count(j =>
                    j.Status == ApprovalStatus.Approved),
                PendingJoinRequestCount = g.JoinRequests.Count(j =>
                    j.Status == ApprovalStatus.Pending),
            })
            .ToListAsync();

        return Ok(groups);
    }

    [HttpPost("groups/{id}/approve")]
    public async Task<IActionResult> ApproveGroup(int id)
    {
        var group = await _db.StudyGroups.FindAsync(id);

        if (group == null)
        {
            return NotFound("Group not found.");
        }

        group.Status = ApprovalStatus.Approved;
        await _db.SaveChangesAsync();

        return Ok("Study group approved.");
    }

    [HttpPost("groups/{id}/reject")]
    public async Task<IActionResult> RejectGroup(int id)
    {
        var group = await _db.StudyGroups.FindAsync(id);

        if (group == null)
        {
            return NotFound("Group not found.");
        }

        group.Status = ApprovalStatus.Rejected;
        await _db.SaveChangesAsync();

        return Ok("Study group rejected.");
    }
}