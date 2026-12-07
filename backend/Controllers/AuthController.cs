using System.Security.Claims;
using FormBuilder.Api.Models;
using FormBuilder.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FormBuilder.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly LocalFormStore _store;
    private readonly JwtTokenService _jwtTokenService;

    public AuthController(LocalFormStore store, JwtTokenService jwtTokenService)
    {
        _store = store;
        _jwtTokenService = jwtTokenService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { message = "Name is required." });
        }

        if (string.IsNullOrWhiteSpace(request.Email) || !request.Email.Contains('@'))
        {
            return BadRequest(new { message = "A valid email address is required." });
        }

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 6)
        {
            return BadRequest(new { message = "Password must be at least 6 characters." });
        }

        var passwordHash = PasswordHashing.HashPassword(request.Password);
        var (user, error) = await _store.CreateUserAsync(request.Name, request.Email, passwordHash, ct);
        if (user is null)
        {
            return Conflict(new { message = error ?? "Account already exists." });
        }

        var (token, expiresAt) = _jwtTokenService.CreateToken(user);
        return Ok(new AuthResponse
        {
            Token = token,
            ExpiresAt = expiresAt,
            User = UserDto.FromAccount(user)
        });
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new { message = "Email and password are required." });
        }

        var user = await _store.GetUserByEmailAsync(request.Email, ct);
        if (user is null || !PasswordHashing.VerifyPassword(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "Invalid email or password." });
        }

        var (token, expiresAt) = _jwtTokenService.CreateToken(user);
        return Ok(new AuthResponse
        {
            Token = token,
            ExpiresAt = expiresAt,
            User = UserDto.FromAccount(user)
        });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized(new { message = "Invalid token." });
        }

        var user = await _store.GetUserByIdAsync(userId, ct);
        if (user is null)
        {
            return Unauthorized(new { message = "User account no longer exists." });
        }

        return Ok(UserDto.FromAccount(user));
    }
}
