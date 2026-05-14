using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;
using StudyGroupApi.Hubs;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace StudyGroupApi.Services
{
    public class DiscussionService : IDiscussionService
    {
        private readonly AppDbContext _db;
        private readonly IHubContext<DiscussionHub> _hubContext;

        public DiscussionService(AppDbContext db, IHubContext<DiscussionHub> hubContext)
        {
            _db = db;
            _hubContext = hubContext;
        }

        public async Task<(bool IsMember, IEnumerable<object>? Messages)> GetMessagesAsync(int groupId, int userId)
        {
            if (!await IsGroupMember(groupId, userId))
            {
                return (false, null);
            }

            var messages = await _db.DiscussionMessages
                .Include(m => m.User)
                .Where(m => m.StudyGroupId == groupId)
                .OrderBy(m => m.CreatedAt)
                .Select(m => new
                {
                    m.Id,
                    m.Content,
                    UserName = m.User.FullName,
                    m.CreatedAt
                })
                .ToListAsync();

            return (true, messages);
        }

        public async Task<(bool IsMember, object? Response)> AddMessageAsync(int groupId, int userId, AddDiscussionMessageDto dto)
        {
            if (!await IsGroupMember(groupId, userId))
            {
                return (false, null);
            }

            var message = new DiscussionMessage
            {
                StudyGroupId = groupId,
                UserId = userId,
                Content = dto.Content
            };

            _db.DiscussionMessages.Add(message);
            await _db.SaveChangesAsync();

            var user = await _db.Users.FindAsync(userId);

            var response = new
            {
                message.Id,
                message.Content,
                UserName = user!.FullName,
                message.CreatedAt
            };

            await _hubContext.Clients
                .Group($"group-{groupId}")
                .SendAsync("ReceiveMessage", response);

            return (true, response);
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
}
