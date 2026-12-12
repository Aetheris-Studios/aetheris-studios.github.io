// AETHERIS BIRTHDAYS - PAGE PUBLIQUE

const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// Éléments de la page
const status = document.getElementById("status");
const todaySection = document.getElementById("today-section");
const todayList = document.getElementById("today-list");
const upcomingSection = document.getElementById("upcoming-section");
const upcomingList = document.getElementById("upcoming-list");
const monthsSection = document.getElementById("months-section");
const monthsContainer = document.getElementById("months");

// ---------- Outils ----------

// Créer un élément HTML avec du texte sécurisé
function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function formatDate(day, month) {
    return day + " " + MONTHS[month - 1];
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
    if (days === 1) return "Tomorrow";
    return "In " + days + " days";
}

// ---------- Chargement ----------

async function loadBirthdays() {
    const { data, error } = await client
        .from("birthdays")
        .select("display_name, birth_day, birth_month")
        .eq("is_public", true)
        .order("birth_month")
        .order("birth_day")
        .order("display_name");

    if (error) {
        status.textContent = "Could not load the birthdays. Please try again later.";
        status.classList.add("error");
        return;
    }

    if (data.length === 0) {
        status.textContent = "No birthdays to display yet.";
        return;
    }

    status.hidden = true;

    renderToday(data);
    renderUpcoming(data);
    renderMonths(data);
}

// ---------- Affichage ----------

function renderToday(birthdays) {
    const todays = birthdays.filter(
        (b) => daysUntilBirthday(b.birth_day, b.birth_month) === 0
    );

    if (todays.length === 0) return;

    todays.forEach((birthday) => {
        const item = document.createElement("li");
        item.appendChild(createElement("div", "item-name", "🎉 " + birthday.display_name));
        todayList.appendChild(item);
    });

    todaySection.hidden = false;
}

function renderUpcoming(birthdays) {
    const upcoming = birthdays
        .map((b) => ({
            ...b,
            days: daysUntilBirthday(b.birth_day, b.birth_month)
        }))
        .filter((b) => b.days > 0)
        .sort((a, b) => a.days - b.days)
        .slice(0, 5);

    if (upcoming.length === 0) return;

    upcoming.forEach((birthday) => {
        const item = document.createElement("li");

        const info = document.createElement("div");
        info.appendChild(createElement("div", "item-name", birthday.display_name));
        info.appendChild(
            createElement("div", "item-date", formatDate(birthday.birth_day, birthday.birth_month))
        );

        item.appendChild(info);
        item.appendChild(createElement("span", "soon", describeDays(birthday.days)));
        upcomingList.appendChild(item);
    });

    upcomingSection.hidden = false;
}

function renderMonths(birthdays) {
    const currentMonth = new Date().getMonth() + 1;

    MONTHS.forEach((monthName, index) => {
        const month = index + 1;
        const inMonth = birthdays.filter((b) => b.birth_month === month);

        if (inMonth.length === 0) return;

        const card = createElement("div", "month-card" + (month === currentMonth ? " current" : ""));
        card.appendChild(createElement("h3", "", monthName));

        const list = createElement("ul", "list");

        inMonth.forEach((birthday) => {
            const item = document.createElement("li");
            item.appendChild(createElement("span", "item-name", birthday.display_name));
            item.appendChild(createElement("span", "item-date", String(birthday.birth_day)));
            list.appendChild(item);
        });

        card.appendChild(list);
        monthsContainer.appendChild(card);
    });

    monthsSection.hidden = false;
}

loadBirthdays();
