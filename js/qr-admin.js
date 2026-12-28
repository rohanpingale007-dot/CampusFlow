
async function startQRAdmin() {

    console.log("QR Admin started!");

    const result = await requireRole("admin");
    if (!result) return;

    const subjectSelect = document.getElementById("qrSubject");
    const form = document.getElementById("qrAttendanceForm");
    const message = document.getElementById("qrMessage");
    const qrResult = document.getElementById("qrResult");
    const qrCodeContainer = document.getElementById("qrCode");
    const expiryText = document.getElementById("qrExpiry");
    const generateButton = document.getElementById("generateQRButton");
    const closeButton = document.getElementById("closeQRButton");

    if (!subjectSelect || !form || !message) {
        console.error("QR HTML elements are missing.");
        return;
    }

    let activeSessionId = null;
    let expiryTimer = null;

    // LOAD SUBJECTS
    async function loadQRSubjects() {

        console.log("Loading QR subjects...");

        message.textContent = "Loading subjects...";

        const { data, error } = await supabaseClient
            .from("subjects")
            .select("id, subject_name")
            .order("subject_name");

        if (error) {
            console.error("Subject error:", error);
            message.textContent = error.message;
            return;
        }

        subjectSelect.replaceChildren();

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Choose a subject";
        subjectSelect.appendChild(placeholder);

        if (!data || data.length === 0) {
            message.textContent = "No subjects found.";
            return;
        }

        data.forEach(subject => {

            const option = document.createElement("option");
            option.value = subject.id;
            option.textContent = subject.subject_name;

            subjectSelect.appendChild(option);

        });

        message.textContent = "Subjects loaded successfully!";

        console.log("Subjects loaded:", data);
    }

    await loadQRSubjects();

    // GENERATE RANDOM TOKEN
    function generateToken() {

        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);

        return Array.from(bytes)
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join("");
    }

    // HASH TOKEN
    async function hashToken(token) {

        const encoded = new TextEncoder().encode(token);

        const hash = await crypto.subtle.digest(
            "SHA-256",
            encoded
        );

        return Array.from(new Uint8Array(hash))
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join("");
    }

    // GENERATE QR
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const subjectId = subjectSelect.value;

        if (!subjectId) {
            message.textContent = "Please select a subject.";
            return;
        }

        generateButton.disabled = true;
        message.textContent = "Generating QR code...";

        qrResult.style.display = "none";
        qrCodeContainer.replaceChildren();

        try {

            const token = generateToken();
            const tokenHash = await hashToken(token);

            const expiry = new Date(Date.now() + 120000);

            const { data, error } = await supabaseClient
                .from("attendance_sessions")
                .insert({
                    subject_id: Number(subjectId),
                    token_hash: tokenHash,
                    expires_at: expiry.toISOString(),
                    created_by: result.user.id
                })
                .select("id")
                .single();

            if (error) throw error;

            activeSessionId = data.id;

            // Open qr.html when scanned
            const scanURL = new URL(
                "qr.html",
                window.location.href
            );

            scanURL.searchParams.set("token", token);

            new QRCode(qrCodeContainer, {
                text: scanURL.toString(),
                width: 230,
                height: 230,
                correctLevel: QRCode.CorrectLevel.H
            });

            qrResult.style.display = "block";

            message.textContent = "QR code generated successfully!";

            expiryText.textContent =
                "QR code expires in 2 minutes.";

            clearTimeout(expiryTimer);

            expiryTimer = setTimeout(() => {

                if (activeSessionId === data.id) {

                    qrResult.style.display = "none";
                    qrCodeContainer.replaceChildren();

                    message.textContent =
                        "QR session expired. Generate a new one.";

                    activeSessionId = null;
                }

            }, 120000);

        } catch (error) {

            console.error("QR generation error:", error);
            message.textContent = error.message;

        } finally {

            generateButton.disabled = false;

        }

    });

    // CLOSE QR DISPLAY
    closeButton.addEventListener("click", () => {

        clearTimeout(expiryTimer);

        qrResult.style.display = "none";
        qrCodeContainer.replaceChildren();

        activeSessionId = null;

        message.textContent = "QR display closed.";

    });

}

startQRAdmin();
