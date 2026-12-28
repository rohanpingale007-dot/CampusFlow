
const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");

// REGISTER

signupForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("signupName").value;
    const email = document.getElementById("signupEmail").value;
    const password = document.getElementById("signupPassword").value;

    const { data, error } = await supabaseClient.auth.signUp({

        email: email,
        password: password,

        options: {
            data: {
                full_name: name
            }
        }

    });

    if (error) {

        authMessage.textContent = error.message;

    } else {

        authMessage.textContent =
            data.session
                ? "Account created! You are logged in."
                : "Account created! Check your email to confirm registration.";

    }

});

// LOGIN

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({

        email: email,
        password: password

    });

    if (error) {

        authMessage.textContent = error.message;

    } else {

        authMessage.textContent = "Login successful!";

        const { data: profile, error: profileError } =
        await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
        if (profileError) {
            authMessage.textContent = profileError.message;
            return;
        }
        window.location.href =
        profile.role === "admin"
        ? "admin.html"
        : "student.html";

    }       

}); 
