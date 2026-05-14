using StudyGroupApi.DTOs;
using System.Threading.Tasks;

namespace StudyGroupApi.Services
{
    public interface IAuthService
    {
        Task<(bool Success, string Message)> RegisterAsync(RegisterDto dto);
        Task<(bool Success, string Message, AuthResponseDto? Data)> LoginAsync(LoginDto dto);
    }
}
