
async function requireRole(requiredRole) {

    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "login.html";
        return null;
    }

    const user = userData.user;

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .single();

    if (profileError || !profile) {
        console.error(profileError);
        document.body.textContent = "Unable to load your profile.";
        return null;
    }

    if (profile.role !== requiredRole) {

        if (profile.role === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "student.html";
        }

        return null;
    }

    return { user, profile };
}

// Logout
document.addEventListener("DOMContentLoaded", () => {

    const logoutButton = document.getElementById("logout");

    if (logoutButton) {

        logoutButton.addEventListener("click", async () => {

            const { error } = await supabaseClient.auth.signOut();

            if (error) {
                document.getElementById("message").textContent =
                    error.message;
            } else {
                window.location.href = "login.html";
            }

        });

    }

});
