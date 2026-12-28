using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace CollegeManagementAPI.Models;

public partial class Teacher
{
    public int TeacherId { get; set; }

    public int UserId { get; set; }

    public int DepartmentId { get; set; }

    public string EmployeeId { get; set; } = null!;

    public string FirstName { get; set; } = null!;

    public string LastName { get; set; } = null!;

    public string? Designation { get; set; }

    public string? Phone { get; set; }

    [ValidateNever]
    public virtual Department? Department { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public virtual ICollection<TeacherSubjectAllocation> TeacherSubjectAllocations { get; set; } = new List<TeacherSubjectAllocation>();

    [JsonIgnore]
    [ValidateNever]
    public virtual User? User { get; set; }
}
