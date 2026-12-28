
async function startAdminDashboard() {

    // 1. ADMIN AUTHENTICATION
    const result = await requireRole("admin");
    if (!result) return;

    const user = result.user;

    // HTML ELEMENTS
    const studentList = document.getElementById("studentList");
    const studentSelect = document.getElementById("attendanceStudent");
    const subjectSelect = document.getElementById("attendanceSubject");
    const attendanceForm = document.getElementById("attendanceForm");
    const attendanceMessage = document.getElementById("attendanceMessage");
    const attendanceDate = document.getElementById("attendanceDate");
    const history = document.getElementById("attendanceHistory");
    const report = document.getElementById("attendanceReport");
    const statsContainer = document.getElementById("adminStats");

    const registeredStudentSelect =
        document.getElementById("registeredStudent");

    const registrationMessage =
        document.getElementById("registrationMessage");

    const subjectForm = document.getElementById("subjectForm");
    const subjectNameInput = document.getElementById("subjectName");
    const subjectMessage = document.getElementById("subjectMessage");
    const subjectList = document.getElementById("subjectList");

    // 2. DATE HELPER
    function getToday() {
        const now = new Date();
        const offset = now.getTimezoneOffset();

        return new Date(now.getTime() - offset * 60000)
            .toISOString()
            .split("T")[0];
    }

    attendanceDate.value = getToday();

    // 3. LOAD STUDENTS
    async function loadStudents() {

        studentList.textContent = "Loading students...";

        const { data: students, error } = await supabaseClient
            .from("students")
            .select("id, full_name, email, course, year")
            .order("id");

        if (error) {
            studentList.textContent = error.message;
            console.error(error);
            return;
        }

        studentList.replaceChildren();

        if (students.length === 0) {
            studentList.textContent = "No students found.";
        }

        students.forEach(student => {

            const card = document.createElement("div");

            const heading = document.createElement("h3");
            heading.textContent = student.full_name;

            const details = document.createElement("p");
            details.textContent =
                student.email + " | " +
                student.course + " | Year " + student.year;

            card.append(heading, details);
            studentList.appendChild(card);

        });

        studentSelect.replaceChildren();

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Select a student";
        placeholder.disabled = true;
        placeholder.selected = true;

        studentSelect.appendChild(placeholder);

        students.forEach(student => {

            const option = document.createElement("option");
            option.value = student.id;
            option.textContent = student.full_name;

            studentSelect.appendChild(option);

        });
    }

    // 4. LOAD SUBJECTS INTO ATTENDANCE DROPDOWN
    async function loadSubjects() {

        const { data: subjects, error } = await supabaseClient
            .from("subjects")
            .select("id, subject_name")
            .order("subject_name");

        if (error) {
            subjectSelect.textContent = error.message;
            console.error(error);
            return;
        }

        subjectSelect.replaceChildren();

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Select a subject";
        placeholder.disabled = true;
        placeholder.selected = true;

        subjectSelect.appendChild(placeholder);

        subjects.forEach(subject => {

            const option = document.createElement("option");
            option.value = subject.id;
            option.textContent = subject.subject_name;

            subjectSelect.appendChild(option);

        });
    }

    // 5. SUBJECT MANAGEMENT
    async function loadSubjectManagement() {

        subjectList.textContent = "Loading subjects...";

        const { data: subjects, error } = await supabaseClient
            .from("subjects")
            .select("id, subject_name")
            .order("subject_name");

        if (error) {
            subjectList.textContent = error.message;
            console.error(error);
            return;
        }

        subjectList.replaceChildren();

        if (subjects.length === 0) {
            subjectList.textContent = "No subjects available.";
            return;
        }

        subjects.forEach(subject => {

            const row = document.createElement("div");

            const name = document.createElement("span");
            name.textContent = subject.subject_name;

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", async () => {

                if (!confirm(
                    "Delete " + subject.subject_name + "?"
                )) {
                    return;
                }

                const { error } = await supabaseClient
                    .from("subjects")
                    .delete()
                    .eq("id", subject.id);

                if (error) {
                    alert(error.message);
                    return;
                }

                await loadSubjectManagement();
                await loadSubjects();
                await loadAdminStats();

            });

            row.append(name, deleteButton);
            subjectList.appendChild(row);

        });
    }

    subjectForm.addEventListener("submit", async event => {

        event.preventDefault();

        const subjectName = subjectNameInput.value.trim();

        if (!subjectName) return;

        subjectMessage.textContent = "Adding subject...";

        const { error } = await supabaseClient
            .from("subjects")
            .insert({
                subject_name: subjectName
            });

        if (error) {
            subjectMessage.textContent =
                error.code === "23505"
                    ? "This subject already exists."
                    : error.message;

            return;
        }

        subjectMessage.textContent = "Subject added successfully!";

        subjectForm.reset();

        await loadSubjectManagement();
        await loadSubjects();
        await loadAdminStats();

    });

    // 6. ATTENDANCE HISTORY
    async function loadAttendanceHistory() {

        history.textContent = "Loading attendance records...";

        const { data, error } = await supabaseClient
            .from("attendance")
            .select(`
                id,
                attendance_date,
                status,
                students (full_name),
                subjects (subject_name)
            `)
            .order("attendance_date", { ascending: false });

        if (error) {
            history.textContent = error.message;
            console.error(error);
            return;
        }

        history.replaceChildren();

        if (data.length === 0) {
            history.textContent = "No attendance records found.";
            return;
        }

        data.forEach(record => {

            const card = document.createElement("div");

            const heading = document.createElement("h3");
            heading.textContent =
                record.students?.full_name ?? "Unknown student";

            const details = document.createElement("p");
            details.textContent =
                "Subject: " +
                (record.subjects?.subject_name ?? "Unknown") +
                " | Date: " + record.attendance_date +
                " | Status: " + record.status.toUpperCase();

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";

            editButton.addEventListener("click", async () => {

                const newStatus = prompt(
                    "Enter present, absent or late:",
                    record.status
                );

                if (newStatus === null) return;

                const status = newStatus.trim().toLowerCase();

                if (!["present", "absent", "late"].includes(status)) {
                    alert("Invalid status.");
                    return;
                }

                const { error } = await supabaseClient
                    .from("attendance")
                    .update({ status })
                    .eq("id", record.id);

                if (error) {
                    alert(error.message);
                    return;
                }

                await loadAttendanceHistory();
                await loadAttendanceReport();
                await loadAdminStats();

            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", async () => {

                if (!confirm("Delete this attendance record?")) return;

                const { error } = await supabaseClient
                    .from("attendance")
                    .delete()
                    .eq("id", record.id);

                if (error) {
                    alert(error.message);
                    return;
                }

                await loadAttendanceHistory();
                await loadAttendanceReport();
                await loadAdminStats();

            });

            card.append(
                heading,
                details,
                editButton,
                deleteButton
            );

            card.appendChild(document.createElement("hr"));
            history.appendChild(card);

        });
    }

    // 7. ATTENDANCE REPORT
    async function loadAttendanceReport() {

        report.textContent = "Calculating attendance...";

        const { data, error } = await supabaseClient
            .from("attendance")
            .select(`
                status,
                students (full_name),
                subjects (subject_name)
            `);

        if (error) {
            report.textContent = error.message;
            console.error(error);
            return;
        }

        report.replaceChildren();

        if (data.length === 0) {
            report.textContent = "No attendance data available.";
            return;
        }

        const groups = {};

        data.forEach(record => {

            const studentName =
                record.students?.full_name ?? "Unknown student";

            const subjectName =
                record.subjects?.subject_name ?? "Unknown subject";

            const key = studentName + "|" + subjectName;

            if (!groups[key]) {
                groups[key] = {
                    student: studentName,
                    subject: subjectName,
                    present: 0,
                    absent: 0,
                    late: 0,
                    total: 0
                };
            }

            const item = groups[key];

            item.total++;

            if (record.status === "present") item.present++;
            if (record.status === "absent") item.absent++;
            if (record.status === "late") item.late++;

        });

        Object.values(groups).forEach(item => {

            const percentage =
                (item.present / item.total) * 100;

            const card = document.createElement("div");

            const heading = document.createElement("h3");
            heading.textContent =
                item.student + " - " + item.subject;

            const details = document.createElement("p");
            details.textContent =
                "Present: " + item.present +
                " | Absent: " + item.absent +
                " | Late: " + item.late +
                " | Total: " + item.total;

            const result = document.createElement("h4");
            result.textContent =
                "Attendance: " + percentage.toFixed(2) + "%";

            card.append(heading, details, result);
            card.appendChild(document.createElement("hr"));

            report.appendChild(card);

        });

        console.log("Attendance reports calculated!");

    }

    // 8. ADMIN DASHBOARD STATISTICS
    async function loadAdminStats() {

        statsContainer.textContent =
            "Loading dashboard statistics...";

        const { count: studentCount, error: studentsError } =
            await supabaseClient
                .from("students")
                .select("*", { count: "exact", head: true });

        if (studentsError) {
            statsContainer.textContent = studentsError.message;
            return;
        }

        const { count: subjectCount, error: subjectsError } =
            await supabaseClient
                .from("subjects")
                .select("*", { count: "exact", head: true });

        if (subjectsError) {
            statsContainer.textContent = subjectsError.message;
            return;
        }

        const { data: attendance, error: attendanceError } =
            await supabaseClient
                .from("attendance")
                .select(`
                    status,
                    subjects (subject_name)
                `);

        if (attendanceError) {
            statsContainer.textContent = attendanceError.message;
            return;
        }

        const total = attendance.length;

        const present = attendance.filter(
            record => record.status === "present"
        ).length;

        const absent = attendance.filter(
            record => record.status === "absent"
        ).length;

        const late = attendance.filter(
            record => record.status === "late"
        ).length;

        const percentage = total > 0
            ? (present / total) * 100
            : 0;

        statsContainer.replaceChildren();

        const overviewHeading = document.createElement("h3");
        overviewHeading.textContent = "Institution Overview";

        const overviewDetails = document.createElement("p");
        overviewDetails.textContent =
            "Total Students: " + studentCount +
            " | Total Subjects: " + subjectCount +
            " | Attendance Records: " + total;

        const attendanceHeading = document.createElement("h3");
        attendanceHeading.textContent = "Overall Attendance";

        const attendanceDetails = document.createElement("p");
        attendanceDetails.textContent =
            "Present: " + present +
            " | Absent: " + absent +
            " | Late: " + late;

        const percentageHeading = document.createElement("h2");
        percentageHeading.textContent =
            percentage.toFixed(2) + "%";

        statsContainer.append(
            overviewHeading,
            overviewDetails,
            attendanceHeading,
            attendanceDetails,
            percentageHeading
        );

        const subjectStats = {};

        attendance.forEach(record => {

            const subjectName =
                record.subjects?.subject_name ?? "Unknown";

            if (!subjectStats[subjectName]) {
                subjectStats[subjectName] = {
                    total: 0,
                    present: 0
                };
            }

            subjectStats[subjectName].total++;

            if (record.status === "present") {
                subjectStats[subjectName].present++;
            }

        });

        const subjectHeading = document.createElement("h3");
        subjectHeading.textContent = "Subject-wise Attendance";

        statsContainer.appendChild(subjectHeading);

        Object.entries(subjectStats).forEach(([name, item]) => {

            const subjectPercentage =
                (item.present / item.total) * 100;

            const line = document.createElement("p");

            line.textContent =
                name + ": " +
                subjectPercentage.toFixed(2) +
                "% (" + item.present +
                "/" + item.total + " present)";

            statsContainer.appendChild(line);

        });

        console.log("Admin statistics loaded!");

    }

    // 9. REGISTER STUDENT ACCOUNT
    async function loadRegisteredAccounts() {

        registeredStudentSelect.innerHTML =
            '<option value="">Loading accounts...</option>';

        const { data: profiles, error } = await supabaseClient
            .from("profiles")
            .select("id, full_name, email")
            .eq("role", "student")
            .order("full_name");

        if (error) {
            registrationMessage.textContent = error.message;
            return;
        }

        const { data: existingStudents, error: studentError } =
            await supabaseClient
                .from("students")
                .select("user_id");

        if (studentError) {
            registrationMessage.textContent = studentError.message;
            return;
        }

        const linkedIds = new Set(
            existingStudents
                .map(student => student.user_id)
                .filter(Boolean)
        );

        registeredStudentSelect.innerHTML =
            '<option value="">Select a registered student</option>';

        profiles
            .filter(profile => !linkedIds.has(profile.id))
            .forEach(profile => {

                const option = document.createElement("option");
                option.value = profile.id;

                option.textContent =
                    profile.full_name + " (" + profile.email + ")";

                registeredStudentSelect.appendChild(option);

            });

        if (registeredStudentSelect.options.length === 1) {
            registeredStudentSelect.options[0].textContent =
                "No unlinked student accounts found";
        }

    }

    document.getElementById("registerStudentForm")
        .addEventListener("submit", async event => {

            event.preventDefault();

            const userId = registeredStudentSelect.value;

            const course =
                document.getElementById("newStudentCourse")
                    .value.trim();

            const year =
                Number(document.getElementById("newStudentYear").value);

            if (!userId || !course || !year) {
                registrationMessage.textContent =
                    "Please complete all fields.";
                return;
            }

            registrationMessage.textContent =
                "Registering student...";

            const { data: profile, error: profileError } =
                await supabaseClient
                    .from("profiles")
                    .select("full_name, email")
                    .eq("id", userId)
                    .single();

            if (profileError || !profile) {
                registrationMessage.textContent =
                    profileError?.message ||
                    "Student profile not found.";
                return;
            }

            const { data: existingRecord, error: lookupError } =
                await supabaseClient
                    .from("students")
                    .select("id")
                    .eq("email", profile.email)
                    .maybeSingle();

            if (lookupError) {
                registrationMessage.textContent = lookupError.message;
                return;
            }

            let result;

            if (existingRecord) {

                result = await supabaseClient
                    .from("students")
                    .update({
                        user_id: userId,
                        full_name: profile.full_name,
                        course: course,
                        year: year
                    })
                    .eq("id", existingRecord.id);

            } else {

                result = await supabaseClient
                    .from("students")
                    .insert([{
                        user_id: userId,
                        full_name: profile.full_name,
                        email: profile.email,
                        course: course,
                        year: year
                    }]);

            }

            if (result.error) {
                registrationMessage.textContent =
                    result.error.message;
                console.error(result.error);
                return;
            }

            registrationMessage.textContent =
                "Student registered and linked successfully!";

            document.getElementById("registerStudentForm").reset();

            await loadStudents();
            await loadRegisteredAccounts();
            await loadAttendanceHistory();
            await loadAttendanceReport();
            await loadAdminStats();

            console.log("Student account linked!");

        });

    // 10. MARK ATTENDANCE
    attendanceForm.addEventListener("submit", async event => {

        event.preventDefault();

        const studentId = Number(studentSelect.value);
        const subjectId = Number(subjectSelect.value);
        const date = attendanceDate.value;

        const status =
            document.getElementById("attendanceStatus").value;

        if (!studentId || !subjectId || !date) {
            attendanceMessage.textContent =
                "Complete all attendance fields.";
            return;
        }

        attendanceMessage.textContent = "Saving attendance...";

        const { error } = await supabaseClient
            .from("attendance")
            .insert({
                student_id: studentId,
                subject_id: subjectId,
                attendance_date: date,
                status: status,
                marked_by: user.id
            });

        if (error) {

            attendanceMessage.textContent =
                error.code === "23505"
                    ? "Attendance already marked for this student, subject and date."
                    : error.message;

            console.error(error);
            return;
        }

        attendanceMessage.textContent =
            "Attendance marked successfully!";

        attendanceForm.reset();
        attendanceDate.value = getToday();

        await loadAttendanceHistory();
        await loadAttendanceReport();
        await loadAdminStats();

    });

    // 11. REFRESH BUTTONS
    document.getElementById("refreshAttendance")
        .addEventListener("click", loadAttendanceHistory);

    document.getElementById("refreshReport")
        .addEventListener("click", loadAttendanceReport);

    document.getElementById("refreshStats")
        .addEventListener("click", loadAdminStats);

    // 12. INITIAL LOAD
    await loadStudents();
    await loadSubjects();
    await loadSubjectManagement();
    await loadRegisteredAccounts();
    await loadAttendanceHistory();
    await loadAttendanceReport();
    await loadAdminStats();

    console.log("CampusFlow Admin Dashboard loaded!");

}

// START DASHBOARD
startAdminDashboard();

// Sidebar active navigation
const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll(".dashboard-section");

const observer = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                navLinks.forEach((link) => {
                    link.classList.remove("active");

                    if (
                        link.getAttribute("href") ===
                        `#${entry.target.id}`
                    ) {
                        link.classList.add("active");
                    }
                });
            }
        });
    },
    {
        threshold: 0.25
    }
);

sections.forEach((section) => observer.observe(section));



