using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using CollegeManagementAPI.Data;
using CollegeManagementAPI.Models;
using CollegeManagementAPI.Models.DTOs;
using CollegeManagementAPI.Services;

namespace CollegeManagementAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class StudentGradesController : ControllerBase
    {
        private readonly CollegeDbContext _context;
        private readonly IEmailService _emailService;

        public StudentGradesController(CollegeDbContext context, IEmailService emailService)
        {
            _context = context;
            _emailService = emailService;
        }

        // GET: api/StudentGrades
        [HttpGet]
        public async Task<ActionResult<IEnumerable<StudentGrade>>> GetStudentGrades()
        {
            return await _context.StudentGrades.ToListAsync();
        }

        // GET: api/StudentGrades/5
        [HttpGet("{id}")]
        public async Task<ActionResult<StudentGrade>> GetStudentGrade(int id)
        {
            var studentGrade = await _context.StudentGrades.FindAsync(id);

            if (studentGrade == null)
            {
                return NotFound();
            }

            return studentGrade;
        }

        // PUT: api/StudentGrades/5
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754
        [HttpPut("{id}")]
        public async Task<IActionResult> PutStudentGrade(int id, StudentGrade studentGrade)
        {
            if (id != studentGrade.GradeId)
            {
                return BadRequest();
            }

            _context.Entry(studentGrade).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!StudentGradeExists(id))
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }

            return NoContent();
        }

        // POST: api/StudentGrades
        // To protect from overposting attacks, see https://go.microsoft.com/fwlink/?linkid=2123754
        [HttpPost]
        public async Task<ActionResult<StudentGrade>> PostStudentGrade(StudentGrade studentGrade)
        {
            _context.StudentGrades.Add(studentGrade);
            await _context.SaveChangesAsync();

            return CreatedAtAction("GetStudentGrade", new { id = studentGrade.GradeId }, studentGrade);
        }

        // DELETE: api/StudentGrades/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteStudentGrade(int id)
        {
            var studentGrade = await _context.StudentGrades.FindAsync(id);
            if (studentGrade == null)
            {
                return NotFound();
            }

            _context.StudentGrades.Remove(studentGrade);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool StudentGradeExists(int id)
        {
            return _context.StudentGrades.Any(e => e.GradeId == id);
        }

        // GET: api/StudentGrades/student/5
        [HttpGet("student/{studentId}")]
        public async Task<ActionResult<IEnumerable<StudentGrade>>> GetGradesByStudentId(int studentId)
        {
            return await _context.StudentGrades
                .Include(g => g.Subject) // Link to Subject table
                .Where(g => g.StudentId == studentId)
                .OrderBy(g => g.Semester) // Sort by Semester 1, 2, 3...
                .ToListAsync();
        }

        // POST: api/StudentGrades/bulk
        [HttpPost("bulk")]
        public async Task<IActionResult> SubmitGrades([FromBody] List<StudentGrade> grades)
        {
            if (grades == null || grades.Count == 0)
                return BadRequest("No marks provided.");

            // 1. Determine if this is a Lab subject based on the SubjectCode
            int subjectId = grades.First().SubjectId;
            var subject = await _context.Subjects.FindAsync(subjectId);
            bool isLab = false;

            if (subject != null && !string.IsNullOrEmpty(subject.SubjectCode))
            {
                // Extract all numbers from the code (e.g., "CS3171" -> ['3','1','7','1'])
                var digits = new string(subject.SubjectCode.Where(char.IsDigit).ToArray());
                // Check if the 3rd digit (index 2) is >= 7
                if (digits.Length >= 3 && int.Parse(digits[2].ToString()) >= 7)
                {
                    isLab = true;
                }
            }

            int updatedCount = 0;
            int addedCount = 0;

            foreach (var incomingGrade in grades)
            {
                // 2. Dynamic Validation Limits
                if (!isLab)
                {
                    if (incomingGrade.InternalMarks > 20) return BadRequest($"Internal marks for Student {incomingGrade.StudentId} cannot exceed 20.");
                    if (incomingGrade.MidSemMarks > 30) return BadRequest($"MidSem marks for Student {incomingGrade.StudentId} cannot exceed 30.");
                    if (incomingGrade.EndSemMarks > 50) return BadRequest($"EndSem marks for Student {incomingGrade.StudentId} cannot exceed 50.");
                }
                else
                {
                    // For Labs, frontend sends the total in EndSemMarks. Max is 100.
                    if (incomingGrade.EndSemMarks > 100) return BadRequest($"Lab marks for Student {incomingGrade.StudentId} cannot exceed 100.");
                    incomingGrade.InternalMarks = 0; // Force to 0 for safety
                    incomingGrade.MidSemMarks = 0;   // Force to 0 for safety
                }

                // Calculate total
                decimal calculatedTotal = (incomingGrade.InternalMarks ?? 0) +
                                          (incomingGrade.MidSemMarks ?? 0) +
                                          (incomingGrade.EndSemMarks ?? 0);

                var existingGrade = await _context.StudentGrades.FirstOrDefaultAsync(g =>
                    g.StudentId == incomingGrade.StudentId &&
                    g.SubjectId == incomingGrade.SubjectId);

                if (existingGrade != null)
                {
                    // DIRTY CHECK
                    bool isChanged = existingGrade.InternalMarks != incomingGrade.InternalMarks ||
                                     existingGrade.MidSemMarks != incomingGrade.MidSemMarks ||
                                     existingGrade.EndSemMarks != incomingGrade.EndSemMarks;

                    if (isChanged)
                    {
                        existingGrade.InternalMarks = incomingGrade.InternalMarks;
                        existingGrade.MidSemMarks = incomingGrade.MidSemMarks;
                        existingGrade.EndSemMarks = incomingGrade.EndSemMarks;
                        existingGrade.TotalMarks = calculatedTotal;
                        existingGrade.ModifiedDate = DateTime.Now;

                        _context.StudentGrades.Update(existingGrade);
                        updatedCount++;
                    }
                }
                else
                {
                    // INSERT new record
                    incomingGrade.TotalMarks = calculatedTotal;
                    incomingGrade.CreatedDate = DateTime.Now;
                    incomingGrade.GradeObtained = "";

                    _context.StudentGrades.Add(incomingGrade);
                    addedCount++;
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = $"Successfully added {addedCount} and updated {updatedCount} records." });
        }

        // POST: api/StudentGrades/bulk
        //[HttpPost("bulk")]
        //public async Task<IActionResult> SubmitGrades([FromBody] List<StudentGrade> grades)
        //{
        //    if (grades == null || grades.Count == 0)
        //        return BadRequest("No grades provided.");

        //    foreach (var grade in grades)
        //    {
        //        // 1. Validate Constraints (Optional but good)
        //        if (grade.InternalMarks > 20) return BadRequest($"Internal marks for Student {grade.StudentId} cannot exceed 20.");
        //        if (grade.MidSemMarks > 30) return BadRequest($"MidSem marks for Student {grade.StudentId} cannot exceed 30.");
        //        if (grade.EndSemMarks > 50) return BadRequest($"EndSem marks for Student {grade.StudentId} cannot exceed 50.");

        //        // 2. Calculate Total Automatically
        //        // We use (value ?? 0) to treat nulls as 0
        //        grade.TotalMarks = (grade.InternalMarks ?? 0) +
        //                           (grade.MidSemMarks ?? 0) +
        //                           (grade.EndSemMarks ?? 0);

        //        //grade.DateOfGrading = DateTime.Now;
        //        grade.GradeObtained = ""; // Admin will assign Grade later based on TotalMarks

        //        _context.StudentGrades.Add(grade);
        //    }

        //    await _context.SaveChangesAsync();
        //    return Ok(new { message = "Grades submitted successfully!" });
        //}

        // POST: api/StudentGrades/process-results
        // This calculates the Grade (A+, A, B, etc.) based on TotalMarks using IIEST Shibpur scale
        [HttpPost("process-results")]
        public async Task<IActionResult> ProcessResults()
        {
            // 1. Get all grades that have marks but NO letter grade yet
            var grades = await _context.StudentGrades
                .Where(g => g.TotalMarks != null && (g.GradeObtained == "" || g.GradeObtained == null))
                .ToListAsync();

            if (grades.Count == 0)
                return Ok(new { message = "No pending grades to process." });

            int processedCount = 0;

            foreach (var grade in grades)
            {
                // 2. Assign Grade using IIEST Shibpur scale (same as CalculateLetterGrade helper)
                grade.GradeObtained = CalculateLetterGrade(grade.TotalMarks);
                processedCount++;
            }

            // 3. Save changes
            await _context.SaveChangesAsync();

            return Ok(new { message = $"Successfully processed {processedCount} student grades." });
        }

        // GET: api/StudentGrades/class/5
        [HttpGet("class/{subjectId}/{semester}")]
        public async Task<ActionResult<IEnumerable<StudentGrade>>> GetGradesForClass(int subjectId, int semester)
        {
            return await _context.StudentGrades
                .Where(g => g.SubjectId == subjectId && g.Semester == semester)
                .ToListAsync();
        }

        // GET: api/StudentGrades/readiness?deptId=1&sem=5
        [HttpGet("readiness")]
        public async Task<IActionResult> GetMarksheetReadiness(int deptId, int sem)
        {
            // 1. Find out how many subjects are actually in this semester's syllabus
            int totalSubjectsInSyllabus = await _context.Subjects
                .CountAsync(s => s.DepartmentId == deptId && s.Semester == sem);

            // 2. Get all students in this specific class along with their email from User table
            var students = await _context.Students
                .Include(s => s.User)
                .Where(s => s.DepartmentId == deptId && s.CurrentSemester == sem)
                .OrderBy(s => s.EnrollmentNo)
                .ToListAsync();

            var studentIds = students.Select(s => s.StudentId).ToList();

            // 3. Batch-load grades and marksheet delivery statuses for all matching students
            var grades = await _context.StudentGrades
                .Where(g => studentIds.Contains(g.StudentId) && g.Semester == sem)
                .ToListAsync();

            var deliveries = await _context.MarksheetDeliveries
                .Where(d => studentIds.Contains(d.StudentId) && d.Semester == sem)
                .ToListAsync();

            var gradesByStudent = grades.GroupBy(g => g.StudentId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var deliveryByStudent = deliveries
                .ToDictionary(d => d.StudentId, d => d);

            var readinessList = new List<object>();

            foreach (var student in students)
            {
                gradesByStudent.TryGetValue(student.StudentId, out var studentGrades);
                studentGrades ??= new List<StudentGrade>();

                int subjectsGraded = studentGrades.Count(g => g.TotalMarks != null);
                bool isReady = totalSubjectsInSyllabus > 0 && subjectsGraded == totalSubjectsInSyllabus;
                bool isPublished = studentGrades.Count > 0 && studentGrades.All(g => g.IsPublished.GetValueOrDefault());

                deliveryByStudent.TryGetValue(student.StudentId, out var delivery);

                readinessList.Add(new
                {
                    studentID = student.StudentId,
                    enrollmentNo = student.EnrollmentNo,
                    studentName = $"{student.FirstName} {student.LastName}",
                    email = student.User?.Email ?? "",
                    totalSubjects = totalSubjectsInSyllabus,
                    gradedSubjects = subjectsGraded,
                    isReady,
                    isPublished,
                    isEmailSent = delivery != null,
                    emailSentAt = delivery?.SentAt,
                    emailSentTo = delivery?.SentToEmail,
                    emailSentCount = delivery?.SentCount ?? 0
                });
            }

            return Ok(readinessList);
        }

        // Helper: Calculate IIEST Shibpur Letter Grade
        private string CalculateLetterGrade(decimal? totalMarks)
        {
            if (!totalMarks.HasValue) return "F";
            decimal score = totalMarks.Value;

            if (score >= 90) return "A+";
            if (score >= 80) return "A";
            if (score >= 70) return "B";
            if (score >= 60) return "C";
            if (score >= 50) return "D";
            if (score >= 40) return "P";
            return "F";
        }

        // Helper: Convert Grade to Points
        private int GetGradePoint(string grade)
        {
            return grade switch
            {
                "A+" => 10,
                "A" => 9,
                "B" => 8,
                "C" => 7,
                "D" => 6,
                "P" => 5,
                _ => 0
            };
        }

        // GET: api/StudentGrades/marksheet?studentId=5&sem=5
        [HttpGet("marksheet")]
        public async Task<IActionResult> GetMarksheetData(int studentId, int sem)
        {
            var student = await _context.Students
                .Include(s => s.Department)
                .FirstOrDefaultAsync(s => s.StudentId == studentId);

            if (student == null) return NotFound("Student not found");

            var grades = await _context.StudentGrades
                .Include(g => g.Subject)
                .Where(g => g.StudentId == studentId && g.Semester == sem)
                .ToListAsync();

            // Calculate exact grades on the fly if they haven't been saved yet
            var subjects = grades.Select(g => {
                string letter = string.IsNullOrEmpty(g.GradeObtained) ? CalculateLetterGrade(g.TotalMarks) : g.GradeObtained;
                int pts = GetGradePoint(letter);
                int credits = g.Subject.Credits > 0 ? g.Subject.Credits : 3; // Fallback to 3 if database has 0

                return new
                {
                    code = g.Subject.SubjectCode,
                    name = g.Subject.SubjectName,
                    credit = credits,
                    letterGrade = letter,
                    totalPointEarned = credits * pts
                };
            }).ToList();

            double totalCredits = subjects.Sum(s => s.credit);
            double totalPoints = subjects.Sum(s => s.totalPointEarned);
            double sgpa = totalCredits > 0 ? Math.Round(totalPoints / totalCredits, 2) : 0;

            var response = new
            {
                studentName = $"{student.FirstName} {student.LastName}",
                enrollmentNo = student.EnrollmentNo,
                program = student.Program ?? "Bachelor of Technology", // Fallback to B.Tech
                department = student.Department.DepartmentName,
                semester = sem,
                session = grades.FirstOrDefault()?.AcademicYear ?? "2024-2025", // Get from first grade record
                subjects = subjects,
                totalCredits = totalCredits,
                totalPoints = totalPoints,
                sgpa = sgpa
            };

            return Ok(response);
        }

        // POST: api/StudentGrades/publish/5/5
        [HttpPost("publish/{studentId}/{sem}")]
        public async Task<IActionResult> PublishGrades(int studentId, int sem)
        {
            var grades = await _context.StudentGrades
                .Where(g => g.StudentId == studentId && g.Semester == sem)
                .ToListAsync();

            if (!grades.Any())
                return NotFound("No grades found for this student and semester.");

            int publishedCount = 0;
            foreach (var grade in grades)
            {
                // Toggle the flag to true
                if (!grade.IsPublished.GetValueOrDefault())
                {
                    grade.IsPublished = true;
                    publishedCount++;
                }
            }

            // Only call SaveChanges if we actually updated something
            if (publishedCount > 0)
            {
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = $"Successfully published {grades.Count} subjects." });
        }

        // POST: api/StudentGrades/unpublish/5/5
        [HttpPost("unpublish/{studentId}/{sem}")]
        public async Task<IActionResult> UnpublishGrades(int studentId, int sem)
        {
            var grades = await _context.StudentGrades
                .Where(g => g.StudentId == studentId && g.Semester == sem)
                .ToListAsync();

            if (!grades.Any())
                return NotFound("No grades found for this student and semester.");

            int unpublishedCount = 0;
            foreach (var grade in grades)
            {
                // Toggle the flag to false
                if (grade.IsPublished.GetValueOrDefault())
                {
                    grade.IsPublished = false;
                    unpublishedCount++;
                }
            }

            // Only call SaveChanges if we actually updated something
            if (unpublishedCount > 0)
            {
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = $"Successfully unpublished {grades.Count} subjects." });
        }

        // POST: api/StudentGrades/send-marksheet
        // Emails the generated marksheet PDF to the student and records delivery status in MarksheetDeliveries
        [HttpPost("send-marksheet")]
        public async Task<IActionResult> SendMarksheetEmail([FromBody] SendMarksheetEmailDto request)
        {
            if (request.StudentId <= 0 || request.Semester <= 0)
                return BadRequest("Valid studentId and semester are required.");

            if (string.IsNullOrWhiteSpace(request.PdfBase64))
                return BadRequest("Marksheet PDF data is required.");

            var student = await _context.Students
                .Include(s => s.User)
                .Include(s => s.Department)
                .FirstOrDefaultAsync(s => s.StudentId == request.StudentId);

            if (student == null)
                return NotFound("Student not found.");

            string? recipientEmail = student.User?.Email;
            if (string.IsNullOrWhiteSpace(recipientEmail))
                return BadRequest($"Student {student.FirstName} {student.LastName} does not have a registered email address.");

            int totalSubjectsInSyllabus = await _context.Subjects
                .CountAsync(s => s.DepartmentId == student.DepartmentId && s.Semester == request.Semester);

            var grades = await _context.StudentGrades
                .Where(g => g.StudentId == request.StudentId && g.Semester == request.Semester)
                .ToListAsync();

            int gradedCount = grades.Count(g => g.TotalMarks != null);
            if (totalSubjectsInSyllabus == 0 || gradedCount < totalSubjectsInSyllabus)
                return BadRequest("Cannot send marksheet until all subjects for this semester are graded.");

            // Decode PDF base64 (strip optional data URI prefix)
            string base64Data = request.PdfBase64.Trim();
            int commaIndex = base64Data.IndexOf(',');
            if (commaIndex >= 0)
                base64Data = base64Data[(commaIndex + 1)..];

            byte[] pdfBytes;
            try
            {
                pdfBytes = Convert.FromBase64String(base64Data);
            }
            catch (FormatException)
            {
                return BadRequest("Invalid PDF base64 payload.");
            }

            if (pdfBytes.Length == 0 || pdfBytes.Length > 10 * 1024 * 1024)
                return BadRequest("Marksheet PDF size is invalid (max 10 MB).");

            // Sanity check PDF header ("%PDF")
            if (pdfBytes.Length < 4 || pdfBytes[0] != 0x25 || pdfBytes[1] != 0x50 || pdfBytes[2] != 0x44 || pdfBytes[3] != 0x46)
                return BadRequest("Uploaded attachment is not a valid PDF document.");

            // Publish grades if requested and not yet published
            bool publishedUpdated = false;
            if (request.PublishIfNeeded)
            {
                foreach (var grade in grades)
                {
                    if (!grade.IsPublished.GetValueOrDefault())
                    {
                        grade.IsPublished = true;
                        publishedUpdated = true;
                    }
                }
            }

            string fileName = string.IsNullOrWhiteSpace(request.FileName)
                ? $"{student.EnrollmentNo}_Sem{request.Semester}_Result.pdf"
                : Path.GetFileName(request.FileName);

            string studentFullName = $"{student.FirstName} {student.LastName}";
            string deptName = student.Department?.DepartmentName ?? "";
            string session = grades.FirstOrDefault()?.AcademicYear ?? "";

            string htmlBody = $@"
                <div style='font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;'>
                    <h2 style='color: #1e293b; margin-top: 0;'>IIEST Shibpur — Official Semester Marksheet</h2>
                    <p style='color: #475569;'>Dear <strong>{System.Net.WebUtility.HtmlEncode(studentFullName)}</strong>,</p>
                    <p style='color: #475569;'>Please find attached your official marksheet for <strong>Semester {request.Semester}</strong>{(string.IsNullOrWhiteSpace(session) ? "" : $" (Academic Session {System.Net.WebUtility.HtmlEncode(session)})")}.</p>
                    <table style='width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;'>
                        <tr><td style='padding: 6px 0; color: #64748b;'>Enrollment No:</td><td style='padding: 6px 0; font-weight: bold; color: #1e293b;'>{System.Net.WebUtility.HtmlEncode(student.EnrollmentNo)}</td></tr>
                        <tr><td style='padding: 6px 0; color: #64748b;'>Department:</td><td style='padding: 6px 0; font-weight: bold; color: #1e293b;'>{System.Net.WebUtility.HtmlEncode(deptName)}</td></tr>
                        <tr><td style='padding: 6px 0; color: #64748b;'>Semester:</td><td style='padding: 6px 0; font-weight: bold; color: #1e293b;'>Semester {request.Semester}</td></tr>
                    </table>
                    <p style='color: #475569;'>Your published results are also available on the Student Portal.</p>
                    <p style='color: #64748b; font-size: 12px; margin-top: 24px;'>This is an automated email from the IIEST College Management System.</p>
                </div>";

            var sendResult = await _emailService.SendEmailAsync(
                recipientEmail,
                $"IIEST Portal — Semester {request.Semester} Marksheet ({student.EnrollmentNo})",
                htmlBody,
                pdfBytes,
                fileName,
                "application/pdf");

            // Track delivery in MarksheetDeliveries table
            int? callerUserId = null;
            string? idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(idClaim, out int parsedId))
                callerUserId = parsedId;

            var delivery = await _context.MarksheetDeliveries
                .FirstOrDefaultAsync(d => d.StudentId == request.StudentId && d.Semester == request.Semester);

            if (delivery == null)
            {
                delivery = new MarksheetDelivery
                {
                    StudentId = request.StudentId,
                    Semester = request.Semester,
                    SentToEmail = recipientEmail,
                    SentAt = DateTime.UtcNow,
                    SentCount = 1,
                    SentByUserId = callerUserId
                };
                _context.MarksheetDeliveries.Add(delivery);
            }
            else
            {
                delivery.SentToEmail = recipientEmail;
                delivery.SentAt = DateTime.UtcNow;
                delivery.SentCount += 1;
                delivery.SentByUserId = callerUserId;
                _context.MarksheetDeliveries.Update(delivery);
            }

            if (publishedUpdated || delivery != null)
            {
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                message = sendResult.DeliveredViaSmtp
                    ? $"Marksheet sent to {recipientEmail}!"
                    : $"Marksheet processed for {recipientEmail} (SMTP not configured — logged in API console).",
                isEmailSent = true,
                emailSentAt = delivery!.SentAt,
                emailSentTo = delivery.SentToEmail,
                emailSentCount = delivery.SentCount,
                isPublished = true,
                deliveredViaSmtp = sendResult.DeliveredViaSmtp
            });
        }


    }
}
