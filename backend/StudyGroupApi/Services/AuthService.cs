using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;
using System.Threading.Tasks;

namespace StudyGroupApi.Services
{
    public class AuthService : IAuthService
    {
        private readonly AppDbContext _db;
        private readonly PasswordHasher<AppUser> _passwordHasher;
        private readonly JwtService _jwtService;

        public AuthService(
            AppDbContext db,
            PasswordHasher<AppUser> passwordHasher,
            JwtService jwtService)
        {
            _db = db;
            _passwordHasher = passwordHasher;
            _jwtService = jwtService;
        }

        public async Task<(bool Success, string Message)> RegisterAsync(RegisterDto dto)
        {
            var emailExists = await _db.Users.AnyAsync(u => u.Email == dto.Email);

            if (emailExists)
            {
                return (false, "Email already exists.");
            }

            if (dto.Role == UserRole.Admin)
            {
                return (false, "You cannot register as Admin.");
            }

            var user = new AppUser
            {
                FullName = dto.FullName,
                Email = dto.Email,
                Role = dto.Role,
                IsApproved = dto.Role == UserRole.Student
            };

            user.PasswordHash = _passwordHasher.HashPassword(user, dto.Password);

            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            if (user.Role == UserRole.GroupCreator)
            {
                return (true, "Group Creator account registered. Waiting for admin approval.");
            }

            return (true, "Student account registered successfully.");
        }

        public async Task<(bool Success, string Message, AuthResponseDto? Data)> LoginAsync(LoginDto dto)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);

            if (user == null)
            {
                return (false, "Invalid email or password.", null);
            }

            var result = _passwordHasher.VerifyHashedPassword(
                user,
                user.PasswordHash,
                dto.Password
            );

            if (result == PasswordVerificationResult.Failed)
            {
                return (false, "Invalid email or password.", null);
            }

            if (!user.IsApproved)
            {
                return (false, "Your account is waiting for admin approval.", null);
            }

            var token = _jwtService.CreateToken(user);

            var responseDto = new AuthResponseDto
            {
                Token = token,
                UserId = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role.ToString()
            };

            return (true, "Login successful.", responseDto);
        }
    }
}
