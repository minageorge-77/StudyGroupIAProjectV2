using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyGroupApi.DTOs;
using StudyGroupApi.Services;

namespace StudyGroupApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GroupsController : ControllerBase
{
    private readonly IGroupService _groupService;

    public GroupsController(IGroupService groupService)
    {
        _groupService = groupService;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetApprovedGroups(
        string? subject,
        string? location,
        DateTime? meetingTime)
    {
        var groups = await _groupService.GetApprovedGroupsAsync(subject, location, meetingTime);
        return Ok(groups);
    }

    [HttpGet("my")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> GetMyGroups()
    {
        var creatorId = UserHelper.GetUserId(User);
        var groups = await _groupService.GetMyGroupsAsync(creatorId);
        return Ok(groups);
    }

    [HttpPost]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> CreateGroup(CreateStudyGroupDto dto)
    {
        var creatorId = UserHelper.GetUserId(User);
        await _groupService.CreateGroupAsync(creatorId, dto);
        return Ok("Study group created. Waiting for admin approval.");
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> UpdateGroup(int id, UpdateStudyGroupDto dto)
    {
        var creatorId = UserHelper.GetUserId(User);
        var found = await _groupService.UpdateGroupAsync(id, creatorId, dto);

        if (!found)
            return NotFound("Group not found.");

        return Ok("Group updated. Waiting for admin approval again.");
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "GroupCreator")]
    public async Task<IActionResult> DeleteGroup(int id)
    {
        var creatorId = UserHelper.GetUserId(User);
        var found = await _groupService.DeleteGroupAsync(id, creatorId);

        if (!found)
            return NotFound("Group not found.");

        return Ok("Group deleted successfully.");
    }

    /// <summary>
    /// Full member roster (creator + approved students). Admins may view any group; others only if they belong to the group.
    /// </summary>
    [HttpGet("{id}/members")]
    [Authorize]
    public async Task<IActionResult> GetGroupMemberRoster(int id)
    {
        var userId = UserHelper.GetUserId(User);
        var isAdmin = User.IsInRole("Admin");

        var (found, allowed, roster) = await _groupService.GetGroupMemberRosterAsync(id, userId, isAdmin);

        if (!found)
            return NotFound("Group not found.");

        if (!allowed)
            return Forbid();

        return Ok(roster);
    }
}