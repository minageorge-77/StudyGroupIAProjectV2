using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyGroupApi.Services;

namespace StudyGroup.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class JoinRequestsController : ControllerBase
{
    private readonly IJoinRequestService _joinRequestService;

    public JoinRequestsController(IJoinRequestService joinRequestService)
    {
        _joinRequestService = joinRequestService;
    }

    [HttpPost("{groupId}")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> RequestToJoin(int groupId)
    {
        var studentId = UserHelper.GetUserId(User);
        var (success, message) = await _joinRequestService.RequestToJoinAsync(groupId, studentId);

        if (!success)
            return BadRequest(message);

        return Ok(message);
    }

    [HttpGet("group/{groupId}")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> GetGroupJoinRequests(int groupId)
    {
        var creatorId = UserHelper.GetUserId(User);
        var (found, requests) = await _joinRequestService.GetGroupJoinRequestsAsync(groupId, creatorId);

        if (!found)
            return NotFound("Group not found.");

        return Ok(requests);
    }

    [HttpPost("{requestId}/approve")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> ApproveRequest(int requestId)
    {
        var creatorId = UserHelper.GetUserId(User);
        var (found, allowed) = await _joinRequestService.ApproveRequestAsync(requestId, creatorId);

        if (!found)
            return NotFound("Request not found.");

        if (!allowed)
            return Forbid();

        return Ok("Join request approved.");
    }

    [HttpPost("{requestId}/reject")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> RejectRequest(int requestId)
    {
        var creatorId = UserHelper.GetUserId(User);
        var (found, allowed) = await _joinRequestService.RejectRequestAsync(requestId, creatorId);

        if (!found)
            return NotFound("Request not found.");

        if (!allowed)
            return Forbid();

        return Ok("Join request rejected.");
    }
}