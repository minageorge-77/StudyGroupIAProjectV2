using StudyGroupApi.DTOs;

namespace StudyGroupApi.Services;

public interface IMaterialService
{
    Task<(bool Allowed, IEnumerable<object>? Materials)> GetMaterialsAsync(int groupId, int userId);
    Task<(bool Allowed, string? FileUrl)> AddMaterialAsync(int groupId, int userId, UploadMaterialDto dto);
}
