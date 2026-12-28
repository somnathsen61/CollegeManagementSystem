using System.Net;
using System.Net.Mail;

namespace CollegeManagementAPI.Services;

public class EmailSettings
{
    public string SmtpHost { get; set; } = "";
    public int SmtpPort { get; set; } = 587;
    public bool EnableSsl { get; set; } = true;
    public string SenderName { get; set; } = "IIEST Portal";
    public string SenderEmail { get; set; } = "";
    public string Username { get; set; } = "";
    public string Password { get; set; } = "";
}

public class EmailSendResult
{
    public bool DeliveredViaSmtp { get; set; }
    public string? Note { get; set; }
}

public interface IEmailService
{
    Task<EmailSendResult> SendEmailAsync(
        string toEmail,
        string subject,
        string htmlBody,
        byte[]? attachmentBytes = null,
        string? attachmentFileName = null,
        string attachmentContentType = "application/pdf");
}

public class EmailService : IEmailService
{
    private readonly EmailSettings _settings;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
    {
        _settings = configuration.GetSection("EmailSettings").Get<EmailSettings>() ?? new EmailSettings();
        _logger = logger;
    }

    public async Task<EmailSendResult> SendEmailAsync(
        string toEmail,
        string subject,
        string htmlBody,
        byte[]? attachmentBytes = null,
        string? attachmentFileName = null,
        string attachmentContentType = "application/pdf")
    {
        bool isConfigured =
            !string.IsNullOrWhiteSpace(_settings.SmtpHost) &&
            !string.IsNullOrWhiteSpace(_settings.SenderEmail) &&
            !string.IsNullOrWhiteSpace(_settings.Password);

        if (!isConfigured)
        {
            // Dev fallback: log the email clearly to the API console so flows can be tested without SMTP
            _logger.LogWarning(
                "SMTP is not configured in appsettings.json (EmailSettings). Logging email instead.\n" +
                "  To: {To}\n  Subject: {Subject}\n  Attachment: {Attachment} ({Size} bytes)\n  Body:\n{Body}",
                toEmail,
                subject,
                attachmentFileName ?? "none",
                attachmentBytes?.Length ?? 0,
                htmlBody);

            return new EmailSendResult
            {
                DeliveredViaSmtp = false,
                Note = "SMTP is not configured; email details were logged to the API console."
            };
        }

        using var message = new MailMessage
        {
            From = new MailAddress(_settings.SenderEmail, _settings.SenderName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };
        message.To.Add(new MailAddress(toEmail));

        MemoryStream? attachmentStream = null;
        try
        {
            if (attachmentBytes != null && attachmentBytes.Length > 0 && !string.IsNullOrWhiteSpace(attachmentFileName))
            {
                attachmentStream = new MemoryStream(attachmentBytes);
                var attachment = new Attachment(attachmentStream, attachmentFileName, attachmentContentType);
                message.Attachments.Add(attachment);
            }

            string smtpUser = string.IsNullOrWhiteSpace(_settings.Username) ? _settings.SenderEmail : _settings.Username;

            using var smtpClient = new SmtpClient(_settings.SmtpHost, _settings.SmtpPort)
            {
                EnableSsl = _settings.EnableSsl,
                Credentials = new NetworkCredential(smtpUser, _settings.Password)
            };

            await smtpClient.SendMailAsync(message);
            _logger.LogInformation("Email sent via SMTP to {To} with subject '{Subject}'.", toEmail, subject);

            return new EmailSendResult
            {
                DeliveredViaSmtp = true
            };
        }
        finally
        {
            attachmentStream?.Dispose();
        }
    }
}
