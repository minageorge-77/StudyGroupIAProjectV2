using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;
using StudyGroupApi.Services;
using System.Security.Claims;

namespace StudyGroupApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class MaterialsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public MaterialsController(AppDbContext context, IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        [HttpPost("upload")]
        [Authorize]
        public async Task<IActionResult> UploadMaterial([FromForm] AddMaterialDto dto)
        {
            if (dto.File == null || dto.File.Length == 0)
                return BadRequest("No file uploaded.");

            var allowedExtensions = new[] { ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".txt", ".png", ".jpg", ".jpeg" };

            var extension = Path.GetExtension(dto.File.FileName).ToLower();

            if (!allowedExtensions.Contains(extension))
                return BadRequest("File type is not allowed.");

            if (dto.File.Length > 10 * 1024 * 1024)
                return BadRequest("File size must be less than 10 MB.");

            var groupExists = await _context.StudyGroups.AnyAsync(g => g.Id == dto.StudyGroupId);

            if (!groupExists)
                return NotFound("Study group not found.");

            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrEmpty(userIdClaim))
            {
                return Unauthorized("User ID not found in token.");
            }

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized("Invalid user ID in token.");
            }

            var uploadsFolder = Path.Combine(_environment.WebRootPath, "uploads", "materials");

            if (!Directory.Exists(uploadsFolder))
                Directory.CreateDirectory(uploadsFolder);

            var storedFileName = $"{Guid.NewGuid()}{extension}";
            var filePath = Path.Combine(uploadsFolder, storedFileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await dto.File.CopyToAsync(stream);
            }

            var fileUrl = $"{Request.Scheme}://{Request.Host}/uploads/materials/{storedFileName}";

            var material = new GroupMaterial
            {
                StudyGroupId = dto.StudyGroupId,
                Title = dto.Title,
                FileUrl = fileUrl,
                OriginalFileName = dto.File.FileName,
                StoredFileName = storedFileName,
                ContentType = dto.File.ContentType,
                FileSize = dto.File.Length,
                UploadedAt = DateTime.UtcNow,
                UploadedByUserId = userId
            };

            _context.GroupMaterials.Add(material);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Material uploaded successfully.",
                material.Id,
                material.Title,
                material.FileUrl,
                material.OriginalFileName,
                material.ContentType,
                material.FileSize,
                material.UploadedAt
            });
        }

        [HttpGet("group/{groupId}")]
        public async Task<IActionResult> GetMaterialsByGroup(int groupId)
        {
            var materials = await _context.GroupMaterials
                .Where(m => m.StudyGroupId == groupId)
                .OrderByDescending(m => m.UploadedAt)
                .Select(m => new
                {
                    m.Id,
                    m.Title,
                    m.FileUrl,
                    m.OriginalFileName,
                    m.ContentType,
                    m.FileSize,
                    m.UploadedAt
                })
                .ToListAsync();

            return Ok(materials);
        }
    }
}