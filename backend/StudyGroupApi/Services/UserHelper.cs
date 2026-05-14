using System.Security.Claims;

namespace StudyGroupApi.Services;

public static class UserHelper
{
    public static int GetUserId(ClaimsPrincipal user)
    {
        var id = user.FindFirstValue(ClaimTypes.NameIdentifier);

        if (id == null)
        {
            throw new Exception("User ID not found in token.");
        }

        return int.Parse(id);
    }
}