namespace StudyGroupApi.Services;

public interface IJoinRequestService
{
    Task<(bool Success, string Message)> RequestToJoinAsync(int groupId, int studentId);
    Task<(bool Found, IEnumerable<object>? Requests)> GetGroupJoinRequestsAsync(int groupId, int creatorId);
    Task<(bool Found, bool Allowed)> ApproveRequestAsync(int requestId, int creatorId);
    Task<(bool Found, bool Allowed)> RejectRequestAsync(int requestId, int creatorId);
}
