using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;
using StudyGroupApi.Services;

namespace StudyGroup.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class JoinRequestsController : ControllerBase
{
    private readonly AppDbContext _db;

    public JoinRequestsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost("{groupId}")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> RequestToJoin(int groupId)
    {
        var studentId = UserHelper.GetUserId(User);

        var group = await _db.StudyGroups.FindAsync(groupId);

        if (group == null || group.Status != ApprovalStatus.Approved)
        {
            return BadRequest("Group is not available.");
        }

        var existingRequest = await _db.JoinRequests.AnyAsync(j =>
            j.StudentId == studentId &&
            j.StudyGroupId == groupId);

        if (existingRequest)
        {
            return BadRequest("You already requested to join this group.");
        }

        var approvedMembersCount = await _db.JoinRequests.CountAsync(j =>
            j.StudyGroupId == groupId &&
            j.Status == ApprovalStatus.Approved);

        if (approvedMembersCount >= group.MaximumMembers)
        {
            return BadRequest("Group is already full.");
        }

        var request = new JoinRequest
        {
            StudentId = studentId,
            StudyGroupId = groupId,
            Status = ApprovalStatus.Pending
        };

        _db.JoinRequests.Add(request);
        await _db.SaveChangesAsync();

        return Ok("Join request sent.");
    }

    [HttpGet("group/{groupId}")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> GetGroupJoinRequests(int groupId)
    {
        var creatorId = UserHelper.GetUserId(User);

        var group = await _db.StudyGroups
            .FirstOrDefaultAsync(g => g.Id == groupId && g.CreatorId == creatorId);

        if (group == null)
        {
            return NotFound("Group not found.");
        }

        var requests = await _db.JoinRequests
            .Include(j => j.Student)
            .Where(j => j.StudyGroupId == groupId)
            .Select(j => new
            {
                j.Id,
                StudentName = j.Student.FullName,
                StudentEmail = j.Student.Email,
                Status = j.Status.ToString(),
                j.CreatedAt
            })
            .ToListAsync();

        return Ok(requests);
    }

    [HttpPost("{requestId}/approve")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> ApproveRequest(int requestId)
    {
        var creatorId = UserHelper.GetUserId(User);

        var request = await _db.JoinRequests
            .Include(j => j.StudyGroup)
            .FirstOrDefaultAsync(j => j.Id == requestId);

        if (request == null)
        {
            return NotFound("Request not found.");
        }

        if (request.StudyGroup.CreatorId != creatorId)
        {
            return Forbid();
        }

        request.Status = ApprovalStatus.Approved;
        await _db.SaveChangesAsync();

        return Ok("Join request approved.");
    }

    [HttpPost("{requestId}/reject")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> RejectRequest(int requestId)
    {
        var creatorId = UserHelper.GetUserId(User);

        var request = await _db.JoinRequests
            .Include(j => j.StudyGroup)
            .FirstOrDefaultAsync(j => j.Id == requestId);

        if (request == null)
        {
            return NotFound("Request not found.");
        }

        if (request.StudyGroup.CreatorId != creatorId)
        {
            return Forbid();
        }

        request.Status = ApprovalStatus.Rejected;
        await _db.SaveChangesAsync();

        return Ok("Join request rejected.");
    }
}