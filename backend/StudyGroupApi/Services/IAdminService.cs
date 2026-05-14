using System.Collections.Generic;
using System.Threading.Tasks;

namespace StudyGroupApi.Services
{
    public interface IAdminService
    {
        Task<IEnumerable<object>> GetPendingCreatorsAsync();
        Task<bool> ApproveCreatorAsync(int id);
        Task<bool> RejectCreatorAsync(int id);
        
        Task<IEnumerable<object>> GetPendingGroupsAsync();
        Task<bool> ApproveGroupAsync(int id);
        Task<bool> RejectGroupAsync(int id);
        
        Task<object> GetDashboardStatsAsync();
        Task<IEnumerable<object>> GetAllCreatorsAsync();
        Task<IEnumerable<object>> GetAllGroupsAsync();
    }
}
