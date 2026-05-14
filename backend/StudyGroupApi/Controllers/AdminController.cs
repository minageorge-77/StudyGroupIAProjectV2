using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyGroupApi.Services;

namespace StudyGroup.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet("pending-creators")]
    public async Task<IActionResult> GetPendingCreators()
    {
        var creators = await _adminService.GetPendingCreatorsAsync();
        return Ok(creators);
    }

    [HttpPost("creators/{id}/approve")]
    public async Task<IActionResult> ApproveCreator(int id)
    {
        var success = await _adminService.ApproveCreatorAsync(id);
        if (!success)
        {
            return NotFound("Group Creator not found.");
        }

        return Ok("Group Creator approved.");
    }

    [HttpPost("creators/{id}/reject")]
    public async Task<IActionResult> RejectCreator(int id)
    {
        var success = await _adminService.RejectCreatorAsync(id);
        if (!success)
        {
            return NotFound("Group Creator not found.");
        }

        return Ok("Group Creator rejected and deleted.");
    }

    [HttpGet("pending-groups")]
    public async Task<IActionResult> GetPendingGroups()
    {
        var groups = await _adminService.GetPendingGroupsAsync();
        return Ok(groups);
    }

    [HttpPost("groups/{id}/approve")]
    public async Task<IActionResult> ApproveGroup(int id)
    {
        var success = await _adminService.ApproveGroupAsync(id);
        if (!success)
        {
            return NotFound("Group not found.");
        }

        return Ok("Study group approved.");
    }

    [HttpPost("groups/{id}/reject")]
    public async Task<IActionResult> RejectGroup(int id)
    {
        var success = await _adminService.RejectGroupAsync(id);
        if (!success)
        {
            return NotFound("Group not found.");
        }

        return Ok("Study group rejected.");
    }

    [HttpGet("dashboard-stats")]
    public async Task<IActionResult> GetDashboardStats()
    {
        var stats = await _adminService.GetDashboardStatsAsync();
        return Ok(stats);
    }

    [HttpGet("creators")]
    public async Task<IActionResult> GetAllCreators()
    {
        var creators = await _adminService.GetAllCreatorsAsync();
        return Ok(creators);
    }

    [HttpGet("groups")]
    public async Task<IActionResult> GetAllGroups()
    {
        var groups = await _adminService.GetAllGroupsAsync();
        return Ok(groups);
    }
}