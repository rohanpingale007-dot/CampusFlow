
const form = document.getElementById("studentForm");
const message = document.getElementById("message");

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const course = document.getElementById("course").value;
    const year = Number(document.getElementById("year").value);

    const { data, error } = await supabaseClient
        .from("students")
        .insert([
            {
                full_name: name,
                email: email,
                course: course,
                year: year
            }
        ])
        .select();

    if (error) {

        message.textContent = error.message;

    } else {

        message.textContent = "Student added successfully!";

        form.reset();

        console.log(data);
    }

});

const studentList = document.getElementById("studentList");

async function loadStudents() {

    studentList.textContent = "Loading students...";

    const { data, error } = await supabaseClient
        .from("students")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        studentList.textContent = error.message;
        return;
    }

    studentList.innerHTML = "";

    if (data.length === 0) {
        studentList.textContent = "No students found.";
        return;
    }

    data.forEach(function(student) {

        const studentCard = document.createElement("div");

        studentCard.innerHTML = `
            <h3>${student.full_name}</h3>
            <p>Email: ${student.email}</p>
            <p>Course: ${student.course}</p>
            <p>Year: ${student.year}</p>
            <hr>
        `;

        studentList.appendChild(studentCard);

    });

}

document.getElementById("loadStudents")
    .addEventListener("click", loadStudents);

loadStudents();


const editForm = document.getElementById("editForm");
const editMessage = document.getElementById("editMessage");

editForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const id = Number(document.getElementById("editId").value);
    const course = document.getElementById("editCourse").value;
    const year = Number(document.getElementById("editYear").value);

    const { data, error } = await supabaseClient
        .from("students")
        .update({
            course: course,
            year: year
        })
        .eq("id", id)
        .select();

    if (error) {

        editMessage.textContent = error.message;

    } else if (!data || data.length === 0) {

        editMessage.textContent = "Student not found or update not permitted.";

    } else {

        editMessage.textContent = "Student updated successfully!";

        editForm.reset();

        loadStudents();

    }

});

const deleteForm = document.getElementById("deleteForm");
const deleteMessage = document.getElementById("deleteMessage");

deleteForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const id = Number(document.getElementById("deleteId").value);

    const confirmed = confirm(
        "Are you sure you want to delete this student?"
    );

    if (!confirmed) return;

    const { data, error } = await supabaseClient
        .from("students")
        .delete()
        .eq("id", id)
        .select();

    if (error) {

        deleteMessage.textContent = error.message;

    } else if (!data || data.length === 0) {

        deleteMessage.textContent = "Student not found or deletion not permitted.";

    } else {

        deleteMessage.textContent = "Student deleted successfully!";

        deleteForm.reset();

        loadStudents();

    }

});
