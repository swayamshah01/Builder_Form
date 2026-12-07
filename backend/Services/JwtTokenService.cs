using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using FormBuilder.Api.Models;

namespace FormBuilder.Api.Services;

public sealed class JwtSettings
{
    public string Issuer { get; set; } = "FormCraft.Api";
    public string Audience { get; set; } = "FormCraft.Client";
    public string SigningKey { get; set; } = "FormCraft-Local-Dev-Jwt-Secret-Key-Change-In-Prod-2026!";
    public int ExpirationMinutes { get; set; } = 120;
}

/// <summary>
/// Issues and validates RFC 7519 HS256 JWT tokens using built-in .NET cryptography.
/// </summary>
public sealed class JwtTokenService
{
    private readonly JwtSettings _settings;
    private readonly byte[] _signingKeyBytes;

    public JwtTokenService(IConfiguration configuration)
    {
        _settings = configuration.GetSection("Jwt").Get<JwtSettings>() ?? new JwtSettings();
        if (string.IsNullOrWhiteSpace(_settings.SigningKey) || _settings.SigningKey.Length < 32)
        {
            throw new InvalidOperationException("Jwt:SigningKey must be at least 32 characters long.");
        }

        _signingKeyBytes = Encoding.UTF8.GetBytes(_settings.SigningKey);
    }

    public (string Token, DateTimeOffset ExpiresAt) CreateToken(UserAccount user)
    {
        var now = DateTimeOffset.UtcNow;
        var expiresAt = now.AddMinutes(_settings.ExpirationMinutes > 0 ? _settings.ExpirationMinutes : 120);

        var headerJson = JsonSerializer.Serialize(new
        {
            alg = "HS256",
            typ = "JWT"
        });

        var payloadJson = JsonSerializer.Serialize(new
        {
            sub = user.Id,
            email = user.Email,
            name = user.Name,
            jti = Guid.NewGuid().ToString("N"),
            iss = _settings.Issuer,
            aud = _settings.Audience,
            iat = now.ToUnixTimeSeconds(),
            exp = expiresAt.ToUnixTimeSeconds()
        });

        var encodedHeader = Base64UrlEncode(Encoding.UTF8.GetBytes(headerJson));
        var encodedPayload = Base64UrlEncode(Encoding.UTF8.GetBytes(payloadJson));
        var signingInput = $"{encodedHeader}.{encodedPayload}";
        var signature = Sign(signingInput);

        return ($"{signingInput}.{signature}", expiresAt);
    }

    public ClaimsPrincipal? ValidateToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;

        var parts = token.Split('.');
        if (parts.Length != 3) return null;

        var signingInput = $"{parts[0]}.{parts[1]}";
        var expectedSignature = SignBytes(signingInput);
        if (!TryBase64UrlDecode(parts[2], out var actualSignature)) return null;

        if (!CryptographicOperations.FixedTimeEquals(actualSignature, expectedSignature))
        {
            return null;
        }

        if (!TryBase64UrlDecode(parts[0], out var headerBytes) ||
            !TryBase64UrlDecode(parts[1], out var payloadBytes))
        {
            return null;
        }

        try
        {
            using var headerDoc = JsonDocument.Parse(headerBytes);
            var alg = headerDoc.RootElement.TryGetProperty("alg", out var algProp) ? algProp.GetString() : null;
            if (!string.Equals(alg, "HS256", StringComparison.Ordinal))
            {
                return null;
            }

            using var payloadDoc = JsonDocument.Parse(payloadBytes);
            var root = payloadDoc.RootElement;

            var iss = root.TryGetProperty("iss", out var issProp) ? issProp.GetString() : null;
            var aud = root.TryGetProperty("aud", out var audProp) ? audProp.GetString() : null;
            if (!string.Equals(iss, _settings.Issuer, StringComparison.Ordinal) ||
                !string.Equals(aud, _settings.Audience, StringComparison.Ordinal))
            {
                return null;
            }

            if (!root.TryGetProperty("exp", out var expProp) || !expProp.TryGetInt64(out var expUnix))
            {
                return null;
            }

            var nowUnix = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (expUnix <= nowUnix - 30)
            {
                return null;
            }

            var sub = root.TryGetProperty("sub", out var subProp) ? subProp.GetString() : null;
            var email = root.TryGetProperty("email", out var emailProp) ? emailProp.GetString() : null;
            var name = root.TryGetProperty("name", out var nameProp) ? nameProp.GetString() : null;

            if (string.IsNullOrWhiteSpace(sub))
            {
                return null;
            }

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, sub),
                new("sub", sub)
            };

            if (!string.IsNullOrWhiteSpace(email))
            {
                claims.Add(new Claim(ClaimTypes.Email, email));
                claims.Add(new Claim("email", email));
            }

            if (!string.IsNullOrWhiteSpace(name))
            {
                claims.Add(new Claim(ClaimTypes.Name, name));
                claims.Add(new Claim("name", name));
            }

            var identity = new ClaimsIdentity(claims, JwtAuthenticationHandler.SchemeName);
            return new ClaimsPrincipal(identity);
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private string Sign(string signingInput) => Base64UrlEncode(SignBytes(signingInput));

    private byte[] SignBytes(string signingInput)
    {
        using var hmac = new HMACSHA256(_signingKeyBytes);
        return hmac.ComputeHash(Encoding.UTF8.GetBytes(signingInput));
    }

    private static string Base64UrlEncode(byte[] bytes)
    {
        return Convert.ToBase64String(bytes)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }

    private static bool TryBase64UrlDecode(string input, out byte[] bytes)
    {
        bytes = [];
        if (string.IsNullOrWhiteSpace(input)) return false;

        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2:
                padded += "==";
                break;
            case 3:
                padded += "=";
                break;
            case 1:
                return false;
        }

        try
        {
            bytes = Convert.FromBase64String(padded);
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
