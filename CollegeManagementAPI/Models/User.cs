using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace CollegeManagementAPI.Models;

public partial class User
{
    public int UserId { get; set; }

    public string Username { get; set; } = null!;

    public string PasswordHash { get; set; } = null!;

    public string Role { get; set; } = null!;

    public string? Email { get; set; }

    public bool? IsActive { get; set; }

    public DateTime? CreatedAt { get; set; }

    public DateTime? ModifiedAt { get; set; }

    [JsonIgnore]
    public virtual Student? Student { get; set; }

    [JsonIgnore]
    public virtual Teacher? Teacher { get; set; }
}
