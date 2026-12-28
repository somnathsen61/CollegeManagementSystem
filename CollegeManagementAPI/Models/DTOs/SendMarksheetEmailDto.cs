namespace CollegeManagementAPI.Models.DTOs;

public class SendMarksheetEmailDto
{
    public int StudentId { get; set; }
    public int Semester { get; set; }
    public string PdfBase64 { get; set; } = "";
    public string? FileName { get; set; }
    public bool PublishIfNeeded { get; set; } = true;
}
