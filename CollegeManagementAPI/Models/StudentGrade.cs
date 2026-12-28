using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace CollegeManagementAPI.Models;

public partial class StudentGrade
{
    public int GradeId { get; set; }

    public int StudentId { get; set; }

    public int SubjectId { get; set; }

    public int? AllocationId { get; set; }

    public decimal? InternalMarks { get; set; }

    public decimal? MidSemMarks { get; set; }

    public decimal? EndSemMarks { get; set; }

    public decimal? TotalMarks { get; set; }

    public string? GradeObtained { get; set; }

    public string AcademicYear { get; set; } = null!;

    public int Semester { get; set; }

    public bool? IsPublished { get; set; }

    public DateTime? CreatedDate { get; set; }

    public DateTime? ModifiedDate { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public virtual TeacherSubjectAllocation? Allocation { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public virtual Student? Student { get; set; }

    [ValidateNever]
    public virtual Subject? Subject { get; set; }
}
