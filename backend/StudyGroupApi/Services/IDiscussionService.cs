using StudyGroupApi.DTOs;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace StudyGroupApi.Services
{
    public interface IDiscussionService
    {
        Task<(bool IsMember, IEnumerable<object>? Messages)> GetMessagesAsync(int groupId, int userId);
        Task<(bool IsMember, object? Response)> AddMessageAsync(int groupId, int userId, AddDiscussionMessageDto dto);
    }
}
