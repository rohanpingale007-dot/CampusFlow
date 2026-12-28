
async function startQRAttendance() {

    const message = document.getElementById("scanMessage");

    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (!token) {
        message.textContent = "Invalid QR code. No token found.";
        return;
    }

    const result = await requireRole("student");

    if (!result) return;

    message.textContent = "Verifying attendance...";

    try {

        const { data, error } = await supabaseClient.rpc(
            "mark_qr_attendance",
            {
                p_token: token
            }
        );

        if (error) throw error;

        if (data === "marked") {

            message.textContent =
                "Success! Your attendance has been marked.";

        } else if (data === "already_marked") {

            message.textContent =
                "Your attendance has already been marked.";

        } else {

            message.textContent =
                "Unexpected response from server.";

        }

    } catch (error) {

        console.error("Attendance error:", error);

        message.textContent =
            error.message || "Unable to mark attendance.";

    }

}

startQRAttendance();
