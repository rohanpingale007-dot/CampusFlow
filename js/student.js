
async function startStudentDashboard() {

    // 1. Verify student login
    const result = await requireRole("student");

    if (!result) return;

    const user = result.user;
    const profile = result.profile;

    // 2. Display student profile information
    document.getElementById("studentName").textContent =
        profile.full_name;

    document.getElementById("studentProfileName").textContent =
        profile.full_name;

    document.getElementById("studentFullName").textContent =
        profile.full_name;

    document.getElementById("studentEmail").textContent =
        user.email;

    // 3. Load student's course and year
    const { data: student, error: studentError } =
        await supabaseClient
            .from("students")
            .select("id, course, year")
            .eq("user_id", user.id)
            .maybeSingle();

    if (studentError) {
        console.error(studentError);
        document.getElementById("message").textContent =
            "Unable to load student information.";
        return;
    }

    const course = student?.course || "Not assigned";
    const year = student?.year || "Not assigned";

    document.getElementById("studentCourse").textContent = course;
    document.getElementById("studentYear").textContent = year;

    document.getElementById("studentProfileCourse").textContent =
        course;

    document.getElementById("studentProfileYear").textContent =
        year;

    // 4. Load attendance
    const attendanceContainer =
        document.getElementById("myAttendance");

    const summaryContainer =
        document.getElementById("myAttendanceSummary");

    if (!attendanceContainer || !summaryContainer) {
        console.error("Attendance containers are missing from student.html");
        return;
    }

    attendanceContainer.textContent = "Loading attendance...";

    summaryContainer.textContent = "Loading attendance summary...";

    const { data: records, error: attendanceError } =
        await supabaseClient
            .from("attendance")
            .select(`
                attendance_date,
                status,
                subjects (subject_name)
            `)
            .order("attendance_date", { ascending: false });

    if (attendanceError) {
        attendanceContainer.textContent = attendanceError.message;
        console.error(attendanceError);
        return;
    }

    attendanceContainer.replaceChildren();
    summaryContainer.replaceChildren();

    if (!records || records.length === 0) {

        attendanceContainer.textContent =
            "No attendance records found.";

        summaryContainer.textContent =
            "Your attendance percentage will appear once attendance is recorded.";

        return;
    }

    // 5. Display attendance history
    records.forEach(record => {

        const card = document.createElement("div");

        const heading = document.createElement("h3");

        heading.textContent =
            record.subjects?.subject_name ?? "Unknown subject";

        const details = document.createElement("p");

        details.textContent =
            "Date: " + record.attendance_date +
            " | Status: " + record.status.toUpperCase();

        card.append(heading, details);
        card.appendChild(document.createElement("hr"));

        attendanceContainer.appendChild(card);

    });

    // 6. Calculate subject-wise attendance
    const subjects = {};

    records.forEach(record => {

        const name =
            record.subjects?.subject_name ?? "Unknown subject";

        if (!subjects[name]) {
            subjects[name] = {
                present: 0,
                absent: 0,
                late: 0,
                total: 0
            };
        }

        subjects[name].total++;

        if (record.status === "present") {
            subjects[name].present++;
        } else if (record.status === "absent") {
            subjects[name].absent++;
        } else if (record.status === "late") {
            subjects[name].late++;
        }

    });

    // 7. Display attendance summaries
    Object.entries(subjects).forEach(([name, item]) => {

        const percentage =
            (item.present / item.total) * 100;

        const card = document.createElement("div");

        const heading = document.createElement("h3");
        heading.textContent = name;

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

        summaryContainer.appendChild(card);

    });

}

startStudentDashboard();
