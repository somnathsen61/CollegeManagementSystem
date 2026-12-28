using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace CollegeManagementAPI.Models;

public partial class Department
{
    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = null!;

    public string DepartmentCode { get; set; } = null!;

    [JsonIgnore]
    public virtual ICollection<Student> Students { get; set; } = new List<Student>();

    [JsonIgnore]
    public virtual ICollection<Subject> Subjects { get; set; } = new List<Subject>();

    [JsonIgnore]
    public virtual ICollection<Teacher> Teachers { get; set; } = new List<Teacher>();
}
