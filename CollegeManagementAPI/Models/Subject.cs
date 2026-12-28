using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace CollegeManagementAPI.Models;

public partial class Subject
{
    public int SubjectId { get; set; }

    public string SubjectName { get; set; } = null!;

    public string SubjectCode { get; set; } = null!;

    public int DepartmentId { get; set; }

    public int Semester { get; set; }

    public int Credits { get; set; }

    public string SubjectLevel { get; set; } = null!;

    [JsonIgnore]
    [ValidateNever]
    public virtual Department? Department { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public virtual ICollection<StudentGrade> StudentGrades { get; set; } = new List<StudentGrade>();

    [JsonIgnore]
    [ValidateNever]
    public virtual ICollection<TeacherSubjectAllocation> TeacherSubjectAllocations { get; set; } = new List<TeacherSubjectAllocation>();
}
