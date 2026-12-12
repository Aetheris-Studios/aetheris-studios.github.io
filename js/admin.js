// AETHERIS BIRTHDAYS - ADMIN PANEL

const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const loginSection = document.getElementById("login");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("login-form");
const message = document.getElementById("message");
const logoutButton = document.getElementById("logout");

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
    return true;
}

// Afficher la connexion
function showLogin() {
    loginSection.style.display = "block";
    dashboard.style.display = "none";
}

// Afficher le tableau de bord
function showDashboard() {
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
    showLogin();
    message.textContent = "You have been disconnected.";
});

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
