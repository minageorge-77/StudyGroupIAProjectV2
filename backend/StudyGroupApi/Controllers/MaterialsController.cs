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
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> AddMaterial(int groupId, [FromForm] UploadMaterialDto dto)
    {
        var userId = UserHelper.GetUserId(User);

        var isMember = await IsGroupMember(groupId, userId);

        if (!isMember)
        {
            return Forbid();
        }

        if (dto.File == null || dto.File.Length == 0)
        {
            return BadRequest(new { message = "File is empty or missing." });
        }

        var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "material", "uploads");
        if (!Directory.Exists(uploadsFolder))
        {
            Directory.CreateDirectory(uploadsFolder);
        }

        var uniqueFileName = Guid.NewGuid().ToString() + "_" + dto.File.FileName;
        var filePath = Path.Combine(uploadsFolder, uniqueFileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await dto.File.CopyToAsync(stream);
        }

        var fileUrl = $"/material/uploads/{uniqueFileName}";

        var material = new GroupMaterial
        {
            StudyGroupId = groupId,
            UploadedByUserId = userId,
            Title = dto.Title,
            FileUrl = fileUrl,
            UploadedAt = DateTime.UtcNow,
            ContentType = dto.File.ContentType,
            FileSize = dto.File.Length,
            OriginalFileName = dto.File.FileName,
            StoredFileName = uniqueFileName,
            CreatedAt = DateTime.UtcNow
        };

        _db.GroupMaterials.Add(material);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Material added successfully.", url = fileUrl });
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