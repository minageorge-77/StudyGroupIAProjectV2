using Microsoft.AspNetCore.Http;

namespace StudyGroupApi.DTOs
{
    public class UploadMaterialDto
    {
        public string Title { get; set; } = string.Empty;
        public IFormFile File { get; set; } = null!;
    }
}
