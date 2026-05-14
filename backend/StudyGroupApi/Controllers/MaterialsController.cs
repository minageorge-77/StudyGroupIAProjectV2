using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyGroupApi.DTOs;
using StudyGroupApi.Services;

namespace StudyGroup.Api.Controllers;

[ApiController]
[Route("api/groups/{groupId}/materials")]
[Authorize]
public class MaterialsController : ControllerBase
{
    private readonly IMaterialService _materialService;

    public MaterialsController(IMaterialService materialService)
    {
        _materialService = materialService;
    }

    [HttpGet]
    public async Task<IActionResult> GetMaterials(int groupId)
    {
        var userId = UserHelper.GetUserId(User);
        var (allowed, materials) = await _materialService.GetMaterialsAsync(groupId, userId);

        if (!allowed)
            return Forbid();

        return Ok(materials);
    }

    [HttpPost]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> AddMaterial(int groupId, [FromForm] UploadMaterialDto dto)
    {
        if (dto.File == null || dto.File.Length == 0)
            return BadRequest(new { message = "File is empty or missing." });

        var userId = UserHelper.GetUserId(User);
        var (allowed, fileUrl) = await _materialService.AddMaterialAsync(groupId, userId, dto);

        if (!allowed)
            return Forbid();

        return Ok(new { message = "Material added successfully.", url = fileUrl });
    }
}