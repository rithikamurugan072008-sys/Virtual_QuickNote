const form = document.querySelector("#note-form");
const composer = document.querySelector(".composer");
const textarea = document.querySelector("#note-input");
const saveButton = document.querySelector("#save-button");
const formMessage = document.querySelector("#form-message");
const notesList = document.querySelector("#notes-list");
const noteCount = document.querySelector("#note-count");
const swatches = Array.from(document.querySelectorAll(".swatch"));
const emptyImageUrl = document.body.dataset.emptyImage || "/static/images/empty-notes.svg";

const NOTE_COLORS = ["teal", "coral", "marigold", "sky", "lavender", "rose"];
const COLOR_LABELS = {
  teal: "Teal",
  coral: "Coral",
  marigold: "Marigold",
  sky: "Sky",
  lavender: "Lavender",
  rose: "Rose",
};

let selectedColor = "teal";

function setSelectedColor(color) {
  if (!NOTE_COLORS.includes(color)) {
    return;
  }
  selectedColor = color;
  if (composer) {
    composer.dataset.selectedColor = color;
  }
  swatches.forEach((swatch) => {
    swatch.setAttribute("aria-checked", String(swatch.dataset.color === color));
  });
}

swatches.forEach((swatch) => {
  swatch.addEventListener("click", () => {
    setSelectedColor(swatch.dataset.color);
  });
});

function showMessage(message, type = "success") {
  formMessage.textContent = message;
  formMessage.classList.toggle("error", type === "error");
}

function formatDate(value) {
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function resolveNoteColor(note) {
  if (note && NOTE_COLORS.includes(note.color)) {
    return note.color;
  }
  const seed = Number.isInteger(note?.id) ? Math.abs(note.id) : 0;
  return NOTE_COLORS[seed % NOTE_COLORS.length];
}

function createNoteCard(note) {
  const color = resolveNoteColor(note);

  const card = document.createElement("article");
  card.className = `note-card note-card--${color}`;
  card.dataset.color = color;

  const text = document.createElement("p");
  text.className = "note-text";
  text.textContent = note.text;

  const meta = document.createElement("div");
  meta.className = "note-meta";

  const badge = document.createElement("span");
  badge.className = `color-badge color-badge--${color}`;
  badge.textContent = COLOR_LABELS[color];

  const date = document.createElement("time");
  date.className = "note-date";
  date.dateTime = note.created_at.replace(" ", "T");
  date.textContent = formatDate(note.created_at);

  meta.append(badge, date);
  card.append(text, meta);
  return card;
}

function createEmptyState() {
  const wrapper = document.createElement("div");
  wrapper.className = "empty-message";

  const img = document.createElement("img");
  img.className = "empty-illustration";
  img.src = emptyImageUrl;
  img.alt = "Open colorful notebook with floating paper planes and sparkles";

  const title = document.createElement("p");
  title.className = "empty-title";
  title.textContent = "A blank canvas awaits";

  const subtitle = document.createElement("p");
  subtitle.className = "empty-subtitle";
  subtitle.textContent = "No notes yet. Pick a colour and capture your first thought above.";

  wrapper.append(img, title, subtitle);
  return wrapper;
}

function updateCount(count) {
  noteCount.textContent = count === 1 ? "1 note" : `${count} notes`;
}

function displayNotes(notes) {
  notesList.replaceChildren();
  updateCount(notes.length);

  if (notes.length === 0) {
    notesList.append(createEmptyState());
    return;
  }

  const fragment = document.createDocumentFragment();
  notes.forEach((note) => fragment.append(createNoteCard(note)));
  notesList.append(fragment);
}

async function loadNotes() {
  notesList.setAttribute("aria-busy", "true");
  try {
    const response = await fetch("/notes");
    const notes = await response.json();
    if (!response.ok) {
      throw new Error(notes.error || "Unable to load notes.");
    }
    displayNotes(notes);
  } catch (error) {
    notesList.replaceChildren();
    const message = document.createElement("p");
    message.className = "load-error";
    message.textContent = error.message || "Unable to load notes. Please try again.";
    notesList.append(message);
  } finally {
    notesList.setAttribute("aria-busy", "false");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("");
  saveButton.disabled = true;

  try {
    const response = await fetch("/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: textarea.value, color: selectedColor }),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Unable to save the note.");
    }

    const emptyMessage = notesList.querySelector(".empty-message");
    if (emptyMessage) {
      notesList.replaceChildren();
    }
    notesList.prepend(createNoteCard(result));
    updateCount(notesList.querySelectorAll(".note-card").length);
    textarea.value = "";
    showMessage("Note saved in colour.");
    notesList.setAttribute("aria-busy", "false");
  } catch (error) {
    showMessage(error.message || "Unable to save the note. Please try again.", "error");
  } finally {
    saveButton.disabled = false;
  }
});

setSelectedColor(selectedColor);
loadNotes();