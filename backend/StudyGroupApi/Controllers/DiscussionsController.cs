using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;
using StudyGroupApi.Hubs;
using StudyGroupApi.Services;

namespace StudyGroup.Api.Controllers;

[ApiController]
[Route("api/groups/{groupId}/discussions")]
[Authorize]
public class DiscussionsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IHubContext<DiscussionHub> _hubContext;

    public DiscussionsController(AppDbContext db, IHubContext<DiscussionHub> hubContext)
    {
        _db = db;
        _hubContext = hubContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetMessages(int groupId)
    {
        var userId = UserHelper.GetUserId(User);

        if (!await IsGroupMember(groupId, userId))
        {
            return Forbid();
        }

        var messages = await _db.DiscussionMessages
            .Include(m => m.User)
            .Where(m => m.StudyGroupId == groupId)
            .OrderBy(m => m.CreatedAt)
            .Select(m => new
            {
                m.Id,
                m.Content,
                UserName = m.User.FullName,
                m.CreatedAt
            })
            .ToListAsync();

        return Ok(messages);
    }

    [HttpPost]
    public async Task<IActionResult> AddMessage(int groupId, AddDiscussionMessageDto dto)
    {
        var userId = UserHelper.GetUserId(User);

        if (!await IsGroupMember(groupId, userId))
        {
            return Forbid();
        }

        var message = new DiscussionMessage
        {
            StudyGroupId = groupId,
            UserId = userId,
            Content = dto.Content
        };

        _db.DiscussionMessages.Add(message);
        await _db.SaveChangesAsync();

        var user = await _db.Users.FindAsync(userId);

        var response = new
        {
            message.Id,
            message.Content,
            UserName = user!.FullName,
            message.CreatedAt
        };

        await _hubContext.Clients
            .Group($"group-{groupId}")
            .SendAsync("ReceiveMessage", response);

        return Ok(response);
    }

    private async Task<bool> IsGroupMember(int groupId, int userId)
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