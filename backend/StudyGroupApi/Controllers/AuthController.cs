using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

using StudyGroupApi.Data;
using StudyGroupApi.DTOs;
using StudyGroupApi.Entities;
using StudyGroupApi.Enums;
using StudyGroupApi.Services;

namespace StudyGroupApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PasswordHasher<AppUser> _passwordHasher;
    private readonly JwtService _jwtService;

    public AuthController(
        AppDbContext db,
        PasswordHasher<AppUser> passwordHasher,
        JwtService jwtService)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _jwtService = jwtService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var emailExists = await _db.Users.AnyAsync(u => u.Email == dto.Email);

        if (emailExists)
        {
            return BadRequest("Email already exists.");
        }

        if (dto.Role == UserRole.Admin)
        {
            return BadRequest("You cannot register as Admin.");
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
            return Ok("Group Creator account registered. Waiting for admin approval.");
        }

        return Ok("Student account registered successfully.");
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);

        if (user == null)
        {
            return Unauthorized("Invalid email or password.");
        }

        var result = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            dto.Password
        );

        if (result == PasswordVerificationResult.Failed)
        {
            return Unauthorized("Invalid email or password.");
        }

        if (!user.IsApproved)
        {
            return Unauthorized("Your account is waiting for admin approval.");
        }

        var token = _jwtService.CreateToken(user);

        return Ok(new AuthResponseDto
        {
            Token = token,
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role.ToString()
        });
    }
}