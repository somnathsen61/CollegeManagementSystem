using CollegeManagementAPI.Data;
using CollegeManagementAPI.Models;
using CollegeManagementAPI.Models.DTOs;
using CollegeManagementAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace CollegeManagementAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly CollegeDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IEmailService _emailService;

        public AuthController(CollegeDbContext context, IConfiguration configuration, IEmailService emailService)
        {
            _context = context;
            _configuration = configuration;
            _emailService = emailService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto request)
        {
            // 1. Check if user already exists
            if (_context.Users.Any(u => u.Username == request.Username))
            {
                return BadRequest("User with this Id already exists.");
            }

            // 2. Create the User Login Entry first
            var newUser = new User
            {
                Username = request.Username,
                Email = request.Email,
                Role = request.Role,
                // SECURITY: Hash the password!
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
            };

            _context.Users.Add(newUser);
            await _context.SaveChangesAsync(); // This generates the UserId

            // 3. Create the Profile based on Role
            if (request.Role == "Student")
            {
                var student = new Student
                {
                    UserId = newUser.UserId, // Link to the user we just made
                    DepartmentId = request.DepartmentId,
                    EnrollmentNo = request.EnrollmentNo ?? request.Username, // Use explicit EnrollmentNo or fall back to Username
                    FirstName = request.FirstName,
                    LastName = request.LastName,
                    Phone = request.Phone,
                    Program = request.Program ?? "B.Tech",
                    CurrentSemester = request.CurrentSemester ?? 1,
                    BatchYear = request.BatchYear ?? DateTime.Now.Year
                };
                _context.Students.Add(student);
            }
            else if (request.Role == "Teacher")
            {
                var teacher = new Teacher
                {
                    UserId = newUser.UserId,
                    DepartmentId = request.DepartmentId,
                    EmployeeId = request.Username, // EmpId is the Username
                    FirstName = request.FirstName,
                    LastName = request.LastName,
                    Phone = request.Phone,
                    Designation = request.Designation ?? "Assistant Professor"
                };
                _context.Teachers.Add(teacher);
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Registration successful!" });
        }

        [HttpPost("login")]
        public IActionResult Login([FromBody] LoginDto request)
        {
            // 1. Find user
            var user = _context.Users.SingleOrDefault(u => u.Username == request.Username);
            if (user == null) return Unauthorized("Invalid username or password.");

            // 2. Check Password
            if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return Unauthorized("Invalid username or password.");
            }

            // GENERATE TOKEN
            string token = CreateToken(user);

            return Ok(new
            {
                token = token,
                role = user.Role,
                userId = user.UserId
            });
        }

        // POST: api/Auth/forgot-password
        // Works for Admin, Teacher, and Student
        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto request)
        {
            const string genericMessage = "If an account with that email address exists, a password reset link has been sent.";

            if (string.IsNullOrWhiteSpace(request.Email))
                return BadRequest("Email address is required.");

            string normalizedEmail = request.Email.Trim().ToLower();
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == normalizedEmail);

            // Prevent user/email enumeration by returning the same message if not found
            if (user == null || user.IsActive == false)
                return Ok(new { message = genericMessage });

            var sendResult = await CreateAndSendResetEmailAsync(user);

            return Ok(new
            {
                message = genericMessage,
                deliveredViaSmtp = sendResult.DeliveredViaSmtp
            });
        }

        // POST: api/Auth/send-reset-link
        // Allows any logged-in user (Admin, Teacher, Student) to trigger an email reset link
        [Authorize]
        [HttpPost("send-reset-link")]
        public async Task<IActionResult> SendResetLinkAuthenticated()
        {
            var user = await GetCurrentUserAsync();
            if (user == null)
                return NotFound("User account not found.");

            if (string.IsNullOrWhiteSpace(user.Email))
                return BadRequest("No email address is registered for your account. Please contact the Administrator.");

            var sendResult = await CreateAndSendResetEmailAsync(user);

            return Ok(new
            {
                message = sendResult.DeliveredViaSmtp
                    ? $"A password reset link has been sent to {MaskEmail(user.Email)}."
                    : $"Password reset link generated for {MaskEmail(user.Email)} (SMTP not configured — check API console logs).",
                maskedEmail = MaskEmail(user.Email),
                deliveredViaSmtp = sendResult.DeliveredViaSmtp
            });
        }

        // GET: api/Auth/verify-reset-token?token=...
        [HttpGet("verify-reset-token")]
        public async Task<IActionResult> VerifyResetToken([FromQuery] string token)
        {
            if (string.IsNullOrWhiteSpace(token))
                return BadRequest("Reset token is required.");

            string tokenHash = HashToken(token.Trim());
            var resetEntry = await _context.PasswordResetTokens
                .Include(t => t.User)
                .FirstOrDefaultAsync(t => t.TokenHash == tokenHash);

            if (resetEntry == null || resetEntry.UsedAt != null || resetEntry.ExpiresAt <= DateTime.UtcNow)
                return BadRequest("This password reset link is invalid or has expired.");

            return Ok(new
            {
                valid = true,
                username = resetEntry.User.Username,
                role = resetEntry.User.Role,
                email = MaskEmail(resetEntry.User.Email ?? "")
            });
        }

        // POST: api/Auth/reset-password
        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Token))
                return BadRequest("Reset token is required.");

            if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 6)
                return BadRequest("New password must be at least 6 characters long.");

            string tokenHash = HashToken(request.Token.Trim());
            var resetEntry = await _context.PasswordResetTokens
                .Include(t => t.User)
                .FirstOrDefaultAsync(t => t.TokenHash == tokenHash);

            if (resetEntry == null || resetEntry.UsedAt != null || resetEntry.ExpiresAt <= DateTime.UtcNow)
                return BadRequest("This password reset link is invalid or has expired.");

            var user = resetEntry.User;
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            user.ModifiedAt = DateTime.UtcNow;

            // Mark this token and any other active tokens for this user as used
            var openTokens = await _context.PasswordResetTokens
                .Where(t => t.UserId == user.UserId && t.UsedAt == null)
                .ToListAsync();
            foreach (var t in openTokens)
            {
                t.UsedAt = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();

            if (!string.IsNullOrWhiteSpace(user.Email))
            {
                await SendPasswordChangedNotificationAsync(user);
            }

            return Ok(new { message = "Password updated successfully. You can now sign in with your new password." });
        }

        // POST: api/Auth/change-password
        // Allows any logged-in user (Admin, Teacher, Student) to update password with their current password
        [Authorize]
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto request)
        {
            if (string.IsNullOrWhiteSpace(request.CurrentPassword))
                return BadRequest("Current password is required.");

            if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 6)
                return BadRequest("New password must be at least 6 characters long.");

            if (request.CurrentPassword == request.NewPassword)
                return BadRequest("New password must be different from your current password.");

            var user = await GetCurrentUserAsync();
            if (user == null)
                return NotFound("User account not found.");

            // Return 400 (not 401) so frontend interceptor doesn't force logout on typo
            if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
                return BadRequest("Current password is incorrect.");

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            user.ModifiedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            if (!string.IsNullOrWhiteSpace(user.Email))
            {
                await SendPasswordChangedNotificationAsync(user);
            }

            return Ok(new { message = "Your password has been updated successfully." });
        }

        private async Task<User?> GetCurrentUserAsync()
        {
            string? idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(idClaim, out int userId))
                return null;

            return await _context.Users.FindAsync(userId);
        }

        private async Task<EmailSendResult> CreateAndSendResetEmailAsync(User user)
        {
            // Invalidate any previously unused reset tokens for this user
            var existingTokens = await _context.PasswordResetTokens
                .Where(t => t.UserId == user.UserId && t.UsedAt == null)
                .ToListAsync();
            foreach (var old in existingTokens)
            {
                old.UsedAt = DateTime.UtcNow;
            }

            // Generate cryptographically secure URL-safe random token
            string rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
                .Replace("+", "-")
                .Replace("/", "_")
                .TrimEnd('=');

            var tokenEntity = new PasswordResetToken
            {
                UserId = user.UserId,
                TokenHash = HashToken(rawToken),
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddMinutes(30)
            };

            _context.PasswordResetTokens.Add(tokenEntity);
            await _context.SaveChangesAsync();

            string frontendUrl = (_configuration["FrontendUrl"] ?? "http://localhost:5173").TrimEnd('/');
            string resetLink = $"{frontendUrl}/reset-password?token={Uri.EscapeDataString(rawToken)}";

            string htmlBody = $@"
                <div style='font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;'>
                    <h2 style='color: #1e293b; margin-top: 0;'>IIEST Portal — Password Reset</h2>
                    <p style='color: #475569;'>Hello <strong>{System.Net.WebUtility.HtmlEncode(user.Username)}</strong> ({System.Net.WebUtility.HtmlEncode(user.Role)}),</p>
                    <p style='color: #475569;'>We received a request to reset your password for the College Management System. Click the button below to verify your email and set a new password:</p>
                    <p style='margin: 24px 0;'>
                        <a href='{resetLink}' style='background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;'>
                            Reset Password
                        </a>
                    </p>
                    <p style='color: #64748b; font-size: 13px;'>Or copy and paste this link into your browser:</p>
                    <p style='color: #2563eb; font-size: 12px; word-break: break-all;'>{resetLink}</p>
                    <p style='color: #64748b; font-size: 12px; margin-top: 24px;'>This link expires in <strong>30 minutes</strong>. If you did not request this reset, you can safely ignore this email.</p>
                </div>";

            return await _emailService.SendEmailAsync(
                user.Email!,
                "IIEST Portal — Password Reset Request",
                htmlBody);
        }

        private async Task SendPasswordChangedNotificationAsync(User user)
        {
            try
            {
                string htmlBody = $@"
                    <div style='font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;'>
                        <h2 style='color: #1e293b; margin-top: 0;'>Password Updated Successfully</h2>
                        <p style='color: #475569;'>Hello <strong>{System.Net.WebUtility.HtmlEncode(user.Username)}</strong>,</p>
                        <p style='color: #475569;'>Your IIEST Portal password was successfully updated on <strong>{DateTime.UtcNow:dd MMM yyyy, HH:mm} UTC</strong>.</p>
                        <p style='color: #64748b; font-size: 12px;'>If you did not make this change, please contact the Administrator immediately.</p>
                    </div>";

                await _emailService.SendEmailAsync(
                    user.Email!,
                    "IIEST Portal — Password Changed",
                    htmlBody);
            }
            catch
            {
                // Do not fail the password change itself if notification email fails
            }
        }

        private static string HashToken(string token)
        {
            byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
            return Convert.ToHexString(bytes);
        }

        private static string MaskEmail(string email)
        {
            int atIndex = email.IndexOf('@');
            if (atIndex <= 1) return email;
            string prefix = email[..Math.Min(2, atIndex)];
            return $"{prefix}***{email[atIndex..]}";
        }

        private string CreateToken(User user)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()), // Stores UserId
                new Claim(ClaimTypes.Name, user.Username),                    // Stores Username
                new Claim(ClaimTypes.Role, user.Role)                         // Stores Role (Student/Teacher/Admin)
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration.GetSection("Jwt:Key").Value!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature);

            var token = new JwtSecurityToken(
                    claims: claims,
                    expires: DateTime.Now.AddDays(1), // Token lasts 1 day
                    signingCredentials: creds
                );

            var jwt = new JwtSecurityTokenHandler().WriteToken(token);
            return jwt;
        }
    }
}
