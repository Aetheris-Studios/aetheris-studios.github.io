// AETHERIS BIRTHDAYS - ADMIN PANEL

const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// Nombre de jours maximum par mois (29 février accepté)
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// Éléments de la page
const panel = document.getElementById("panel");
const loginSection = document.getElementById("login");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("login-form");
const message = document.getElementById("message");
const logoutButton = document.getElementById("logout");

const statTotal = document.getElementById("stat-total");
const statPublic = document.getElementById("stat-public");
const statNext = document.getElementById("stat-next");

const birthdayForm = document.getElementById("birthday-form");
const formTitle = document.getElementById("form-title");
const idInput = document.getElementById("birthday-id");
const nameInput = document.getElementById("display-name");
const dayInput = document.getElementById("birth-day");
const monthInput = document.getElementById("birth-month");
const publicInput = document.getElementById("is-public");
const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-button");
const formMessage = document.getElementById("form-message");

const upcomingList = document.getElementById("upcoming-list");
const birthdayList = document.getElementById("birthday-list");
const listMessage = document.getElementById("list-message");

// Liste des anniversaires chargés depuis Supabase
let birthdays = [];

// ---------- Connexion et droits administrateur ----------

// Vérifier les droits administrateur
async function checkAdmin() {
    const { data, error } = await client.rpc("is_birthday_admin");

    if (error || data !== true) {
        await client.auth.signOut();
        showLogin();
        message.textContent =
            "Access denied. Administrator privileges required.";
        return false;
    }

    showDashboard();
    await loadBirthdays();
    return true;
}

// Afficher la connexion
function showLogin() {
    panel.classList.remove("wide");
    loginSection.style.display = "block";
    dashboard.style.display = "none";
}

// Afficher le tableau de bord
function showDashboard() {
    panel.classList.add("wide");
    loginSection.style.display = "none";
    dashboard.style.display = "block";
}

// Connexion
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    message.textContent = "Connecting...";

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const { error } = await client.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        message.textContent = "Login failed. Check your credentials.";
        return;
    }

    await checkAdmin();
});

// Déconnexion
logoutButton.addEventListener("click", async () => {
    await client.auth.signOut();
    birthdays = [];
    resetForm();
    showLogin();
    message.textContent = "You have been disconnected.";
});

// ---------- Outils ----------

// Créer un élément HTML avec du texte sécurisé
function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

// Afficher un message (rouge si erreur, vert sinon)
function setFeedback(element, text, isError) {
    element.textContent = text;
    element.className = "feedback " + (text ? (isError ? "error" : "ok") : "");
}

function formatDate(day, month) {
    return day + " " + MONTHS[month - 1];
}

function isValidDate(day, month) {
    return month >= 1 && month <= 12 && day >= 1 && day <= DAYS_IN_MONTH[month - 1];
}

// Nombre de jours avant le prochain anniversaire (0 = aujourd'hui)
function daysUntilBirthday(day, month) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let next = new Date(today.getFullYear(), month - 1, day);

    if (next < today) {
        next = new Date(today.getFullYear() + 1, month - 1, day);
    }

    return Math.round((next - today) / 86400000);
}

function describeDays(days) {
    if (days === 0) return "Today 🎂";
    if (days === 1) return "Tomorrow";
    return "In " + days + " days";
}

// ---------- Chargement et affichage ----------

async function loadBirthdays() {
    setFeedback(listMessage, "", false);

    const { data, error } = await client
        .from("birthdays")
        .select("*")
        .order("birth_month")
        .order("birth_day")
        .order("display_name");

    if (error) {
        setFeedback(listMessage, "Could not load the birthdays.", true);
        return;
    }

    birthdays = data;
    renderAll();
}

function renderAll() {
    renderStats();
    renderUpcoming();
    renderList();
}

function sortedByNextBirthday() {
    return [...birthdays].sort((a, b) =>
        daysUntilBirthday(a.birth_day, a.birth_month) -
        daysUntilBirthday(b.birth_day, b.birth_month)
    );
}

function renderStats() {
    statTotal.textContent = birthdays.length;
    statPublic.textContent = birthdays.filter((b) => b.is_public).length;

    const upcoming = sortedByNextBirthday();

    if (upcoming.length === 0) {
        statNext.textContent = "-";
    } else {
        statNext.textContent = upcoming[0].display_name;
    }
}

function renderUpcoming() {
    upcomingList.replaceChildren();

    const upcoming = sortedByNextBirthday().slice(0, 5);

    if (upcoming.length === 0) {
        const item = createElement("li", "empty", "No birthdays yet.");
        upcomingList.appendChild(item);
        return;
    }

    upcoming.forEach((birthday) => {
        const item = document.createElement("li");

        const info = document.createElement("div");
        info.appendChild(createElement("div", "item-name", birthday.display_name));
        info.appendChild(
            createElement("div", "item-date", formatDate(birthday.birth_day, birthday.birth_month))
        );

        const days = daysUntilBirthday(birthday.birth_day, birthday.birth_month);

        item.appendChild(info);
        item.appendChild(createElement("span", "soon", describeDays(days)));
        upcomingList.appendChild(item);
    });
}

function renderList() {
    birthdayList.replaceChildren();

    if (birthdays.length === 0) {
        const item = createElement("li", "empty", "No birthdays registered yet.");
        birthdayList.appendChild(item);
        return;
    }

    birthdays.forEach((birthday) => {
        const item = document.createElement("li");

        const info = document.createElement("div");

        const nameLine = createElement("div", "item-name", birthday.display_name);
        const badge = createElement(
            "span",
            "badge " + (birthday.is_public ? "public" : "private"),
            birthday.is_public ? "Public" : "Hidden"
        );
        nameLine.appendChild(badge);

        info.appendChild(nameLine);
        info.appendChild(
            createElement("div", "item-date", formatDate(birthday.birth_day, birthday.birth_month))
        );

        const actions = createElement("div", "item-actions");

        const editButton = createElement("button", "btn-secondary btn-small", "Edit");
        editButton.type = "button";
        editButton.addEventListener("click", () => startEdit(birthday));

        const deleteButton = createElement("button", "btn-danger btn-small", "Delete");
        deleteButton.type = "button";
        deleteButton.addEventListener("click", () => deleteBirthday(birthday));

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        item.appendChild(info);
        item.appendChild(actions);
        birthdayList.appendChild(item);
    });
}

// ---------- Formulaire : ajouter / modifier ----------

function resetForm() {
    birthdayForm.reset();
    idInput.value = "";
    formTitle.textContent = "Add a birthday";
    saveButton.textContent = "Add birthday";
    cancelButton.hidden = true;
}

function startEdit(birthday) {
    idInput.value = birthday.id;
    nameInput.value = birthday.display_name;
    dayInput.value = birthday.birth_day;
    monthInput.value = birthday.birth_month;
    publicInput.checked = birthday.is_public;

    formTitle.textContent = "Edit a birthday";
    saveButton.textContent = "Save changes";
    cancelButton.hidden = false;
    setFeedback(formMessage, "", false);

    birthdayForm.scrollIntoView({ behavior: "smooth", block: "center" });
    nameInput.focus();
}

cancelButton.addEventListener("click", () => {
    resetForm();
    setFeedback(formMessage, "", false);
});

birthdayForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const day = parseInt(dayInput.value, 10);
    const month = parseInt(monthInput.value, 10);

    if (!name) {
        setFeedback(formMessage, "Please enter a name.", true);
        return;
    }

    if (!isValidDate(day, month)) {
        setFeedback(formMessage, "This date does not exist.", true);
        return;
    }

    const payload = {
        display_name: name,
        birth_day: day,
        birth_month: month,
        is_public: publicInput.checked
    };

    const isEditing = idInput.value !== "";

    saveButton.disabled = true;
    setFeedback(formMessage, "Saving...", false);

    let result;

    if (isEditing) {
        result = await client
            .from("birthdays")
            .update(payload)
            .eq("id", idInput.value)
            .select();
    } else {
        result = await client
            .from("birthdays")
            .insert(payload)
            .select();
    }

    saveButton.disabled = false;

    if (result.error || !result.data || result.data.length === 0) {
        setFeedback(formMessage, "Could not save. Please try again.", true);
        return;
    }

    resetForm();
    setFeedback(formMessage, isEditing ? "Birthday updated." : "Birthday added.", false);
    await loadBirthdays();
});

// ---------- Suppression ----------

async function deleteBirthday(birthday) {
    const confirmed = confirm(
        'Delete the birthday of "' + birthday.display_name + '"?\nThis cannot be undone.'
    );

    if (!confirmed) return;

    const { data, error } = await client
        .from("birthdays")
        .delete()
        .eq("id", birthday.id)
        .select();

    if (error || !data || data.length === 0) {
        setFeedback(listMessage, "Could not delete this birthday.", true);
        return;
    }

    // Si on supprimait la fiche en cours de modification, on vide le formulaire
    if (idInput.value === birthday.id) {
        resetForm();
    }

    setFeedback(listMessage, "Birthday deleted.", false);
    await loadBirthdays();
}

// ---------- Démarrage ----------

// Vérifier une session existante
async function initialize() {
    const { data } = await client.auth.getSession();

    if (data.session) {
        await checkAdmin();
    } else {
        showLogin();
    }
}

initialize();
