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
    private readonly IDiscussionService _discussionService;

    public DiscussionsController(IDiscussionService discussionService)
    {
        _discussionService = discussionService;
    }

    [HttpGet]
    public async Task<IActionResult> GetMessages(int groupId)
    {
        var userId = UserHelper.GetUserId(User);

        var (isMember, messages) = await _discussionService.GetMessagesAsync(groupId, userId);

        if (!isMember)
        {
            return Forbid();
        }

        return Ok(messages);
    }

    [HttpPost]
    public async Task<IActionResult> AddMessage(int groupId, AddDiscussionMessageDto dto)
    {
        var userId = UserHelper.GetUserId(User);

        var (isMember, response) = await _discussionService.AddMessageAsync(groupId, userId, dto);

        if (!isMember)
        {
            return Forbid();
        }

        return Ok(response);
    }
}