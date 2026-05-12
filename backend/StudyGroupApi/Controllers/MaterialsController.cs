using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;
using StudyGroupApi.Services;

namespace StudyGroup.Api.Controllers;

[ApiController]
[Route("api/groups/{groupId}/materials")]
[Authorize]
public class MaterialsController : ControllerBase
{
    private readonly AppDbContext _db;

    public MaterialsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetMaterials(int groupId)
    {
        var userId = UserHelper.GetUserId(User);

        var isMember = await IsGroupMember(groupId, userId);

        if (!isMember)
        {
            return Forbid();
        }

        var materials = await _db.GroupMaterials
            .Include(m => m.UploadedByUser)
            .Where(m => m.StudyGroupId == groupId)
            .Select(m => new
            {
                m.Id,
                m.Title,
                m.FileUrl,
                UploadedBy = m.UploadedByUser.FullName,
                m.CreatedAt
            })
            .ToListAsync();

        return Ok(materials);
    }

    [HttpPost]
    public async Task<IActionResult> AddMaterial(int groupId, AddMaterialDto dto)
    {
        var userId = UserHelper.GetUserId(User);

        var isMember = await IsGroupMember(groupId, userId);

        if (!isMember)
        {
            return Forbid();
        }

        var material = new GroupMaterial
        {
            StudyGroupId = groupId,
            UploadedByUserId = userId,
            Title = dto.Title,
            FileUrl = dto.FileUrl
        };

        _db.GroupMaterials.Add(material);
        await _db.SaveChangesAsync();

        return Ok("Material added successfully.");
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