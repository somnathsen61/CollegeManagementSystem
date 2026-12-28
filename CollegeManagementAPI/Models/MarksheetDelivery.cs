using System;
using System.Text.Json.Serialization;

namespace CollegeManagementAPI.Models;

public partial class MarksheetDelivery
{
    public int Id { get; set; }

    public int StudentId { get; set; }

    public int Semester { get; set; }

    public string SentToEmail { get; set; } = null!;

    public DateTime SentAt { get; set; } = DateTime.UtcNow;

    public int SentCount { get; set; } = 1;

    public int? SentByUserId { get; set; }

    [JsonIgnore]
    public virtual Student Student { get; set; } = null!;

    [JsonIgnore]
    public virtual User? SentByUser { get; set; }
}
