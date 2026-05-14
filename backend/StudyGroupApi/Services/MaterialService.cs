using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Entities;

namespace StudyGroupApi.Services;

public class MaterialService : IMaterialService
{
    private readonly AppDbContext _db;
    private readonly IMembershipService _membership;
    private readonly IWebHostEnvironment _env;

    public MaterialService(AppDbContext db, IMembershipService membership, IWebHostEnvironment env)
    {
        _db = db;
        _membership = membership;
        _env = env;
    }

    public async Task<(bool Allowed, IEnumerable<object>? Materials)> GetMaterialsAsync(
        int groupId, int userId)
    {
        if (!await _membership.IsGroupMemberAsync(groupId, userId))
            return (false, null);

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
            } as object)
            .ToListAsync();

        return (true, materials);
    }

    public async Task<(bool Allowed, string? FileUrl)> AddMaterialAsync(
        int groupId, int userId, UploadMaterialDto dto)
    {
        if (!await _membership.IsGroupMemberAsync(groupId, userId))
            return (false, null);

        var uploadsFolder = Path.Combine(_env.WebRootPath, "material", "uploads");
        if (!Directory.Exists(uploadsFolder))
            Directory.CreateDirectory(uploadsFolder);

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

        return (true, fileUrl);
    }
}
