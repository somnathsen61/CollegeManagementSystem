using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace CollegeManagementAPI.Models;

public partial class TeacherSubjectAllocation
{
    public int AllocationId { get; set; }

    public int TeacherId { get; set; }

    public int SubjectId { get; set; }

    public string AcademicYear { get; set; } = null!;

    public string SemesterType { get; set; } = null!;

    [JsonIgnore]
    [ValidateNever]
    public virtual ICollection<StudentGrade> StudentGrades { get; set; } = new List<StudentGrade>();

    [JsonIgnore]
    [ValidateNever]
    public virtual Subject? Subject { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public virtual Teacher? Teacher { get; set; }
}
