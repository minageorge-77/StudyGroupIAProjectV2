using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace StudyGroupApi.DTOs
{
    public class AddMaterialDto
    {
        [Required]
        public int StudyGroupId { get; set; }

        [Required]
        public string Title { get; set; }

        [Required]
        public IFormFile File { get; set; }
    }
}