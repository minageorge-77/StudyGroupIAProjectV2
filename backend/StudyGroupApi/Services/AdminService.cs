using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.Enums;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace StudyGroupApi.Services
{
    public class AdminService : IAdminService
    {
        private readonly AppDbContext _db;

        public AdminService(AppDbContext db)
        {
            _db = db;
        }

        public async Task<IEnumerable<object>> GetPendingCreatorsAsync()
        {
            return await _db.Users
                .Where(u => u.Role == UserRole.GroupCreator && !u.IsApproved)
                .Select(u => new
                {
                    u.Id,
                    u.FullName,
                    u.Email,
                    Role = u.Role.ToString(),
                    u.CreatedAt
                })
                .ToListAsync();
        }

        public async Task<bool> ApproveCreatorAsync(int id)
        {
            var creator = await _db.Users.FindAsync(id);

            if (creator == null || creator.Role != UserRole.GroupCreator)
            {
                return false;
            }

            creator.IsApproved = true;
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<bool> RejectCreatorAsync(int id)
        {
            var creator = await _db.Users.FindAsync(id);

            if (creator == null || creator.Role != UserRole.GroupCreator)
            {
                return false;
            }

            _db.Users.Remove(creator);
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<IEnumerable<object>> GetPendingGroupsAsync()
        {
            return await _db.StudyGroups
                .Include(g => g.Creator)
                .Where(g => g.Status == ApprovalStatus.Pending)
                .Select(g => new
                {
                    g.Id,
                    CreatorName = g.Creator.FullName,
                    CreatorEmail = g.Creator.Email,
                    g.Subject,
                    g.Description,
                    g.MaximumMembers,
                    MeetingType = g.MeetingType.ToString(),
                    g.Location,
                    g.MeetingSchedule,
                    Status = g.Status.ToString(),
                    ApprovedMemberCount = g.JoinRequests.Count(j =>
                        j.Status == ApprovalStatus.Approved),
                    PendingJoinRequestCount = g.JoinRequests.Count(j =>
                        j.Status == ApprovalStatus.Pending),
                })
                .ToListAsync();
        }

        public async Task<bool> ApproveGroupAsync(int id)
        {
            var group = await _db.StudyGroups.FindAsync(id);

            if (group == null)
            {
                return false;
            }

            group.Status = ApprovalStatus.Approved;
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<bool> RejectGroupAsync(int id)
        {
            var group = await _db.StudyGroups.FindAsync(id);

            if (group == null)
            {
                return false;
            }

            group.Status = ApprovalStatus.Rejected;
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<object> GetDashboardStatsAsync()
        {
            var studentsCount = await _db.Users.CountAsync(u => u.Role == UserRole.Student);
            var creatorsCount = await _db.Users.CountAsync(u => u.Role == UserRole.GroupCreator);
            var pendingCreatorsCount = await _db.Users.CountAsync(u => u.Role == UserRole.GroupCreator && !u.IsApproved);
            var approvedCreatorsCount = creatorsCount - pendingCreatorsCount;
            
            var groupsCount = await _db.StudyGroups.CountAsync();
            var pendingGroupsCount = await _db.StudyGroups.CountAsync(g => g.Status == ApprovalStatus.Pending);
            var approvedGroupsCount = await _db.StudyGroups.CountAsync(g => g.Status == ApprovalStatus.Approved);
            var rejectedGroupsCount = await _db.StudyGroups.CountAsync(g => g.Status == ApprovalStatus.Rejected);

            return new
            {
                StudentsCount = studentsCount,
                AllCreatorsCount = creatorsCount,
                PendingCreatorsCount = pendingCreatorsCount,
                ApprovedCreatorsCount = approvedCreatorsCount,
                RejectedCreatorsCount = 0,
                AllGroupsCount = groupsCount,
                PendingGroupsCount = pendingGroupsCount,
                ApprovedGroupsCount = approvedGroupsCount,
                RejectedGroupsCount = rejectedGroupsCount
            };
        }

        public async Task<IEnumerable<object>> GetAllCreatorsAsync()
        {
            return await _db.Users
                .Where(u => u.Role == UserRole.GroupCreator)
                .Select(u => new
                {
                    u.Id,
                    u.FullName,
                    u.Email,
                    Role = u.Role.ToString(),
                    Status = u.IsApproved ? "approved" : "pending",
                    u.CreatedAt
                })
                .ToListAsync();
        }

        public async Task<IEnumerable<object>> GetAllGroupsAsync()
        {
            return await _db.StudyGroups
                .Include(g => g.Creator)
                .Select(g => new
                {
                    g.Id,
                    CreatorName = g.Creator.FullName,
                    CreatorEmail = g.Creator.Email,
                    g.Subject,
                    g.Description,
                    g.MaximumMembers,
                    MeetingType = g.MeetingType.ToString(),
                    g.Location,
                    g.MeetingSchedule,
                    Status = g.Status.ToString().ToLower(),
                    ApprovedMemberCount = g.JoinRequests.Count(j => j.Status == ApprovalStatus.Approved),
                    PendingJoinRequestCount = g.JoinRequests.Count(j => j.Status == ApprovalStatus.Pending),
                })
                .ToListAsync();
        }
    }
}
