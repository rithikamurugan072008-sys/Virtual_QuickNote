document.addEventListener("DOMContentLoaded", () => {
  const noteForm = document.getElementById("note-form");
  const noteInput = document.getElementById("note-input");
  const saveBtn = document.getElementById("save-btn");
  const statusMessage = document.getElementById("status-message");
  const loadingMessage = document.getElementById("loading-message");
  const emptyMessage = document.getElementById("empty-message");
  const notesList = document.getElementById("notes-list");
  const notesCount = document.getElementById("notes-count");

  let messageTimer = null;

  function showMessage(text, type) {
    if (messageTimer) {
      clearTimeout(messageTimer);
      messageTimer = null;
    }

    statusMessage.textContent = text;
    statusMessage.className = `status-message ${type}`;
    statusMessage.hidden = false;

    if (type === "success") {
      messageTimer = setTimeout(() => {
        statusMessage.hidden = true;
      }, 3000);
    }
  }

  function updateNotesState() {
    const count = notesList.children.length;
    emptyMessage.hidden = count > 0;
    notesCount.textContent = count === 1 ? "1 note" : `${count} notes`;
  }

  function createNoteCard(note) {
    const card = document.createElement("article");
    card.className = "note-card";

    const textEl = document.createElement("p");
    textEl.className = "note-text";
    textEl.textContent = note.text;

    const dateEl = document.createElement("p");
    dateEl.className = "note-date";
    dateEl.textContent = note.created_at;

    card.appendChild(textEl);
    card.appendChild(dateEl);
    return card;
  }

  async function loadNotes() {
    loadingMessage.hidden = false;
    emptyMessage.hidden = true;
    notesCount.textContent = "";

    try {
      const response = await fetch("/notes");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load notes.");
      }

      notesList.innerHTML = "";
      data.forEach((note) => {
        notesList.appendChild(createNoteCard(note));
      });

      updateNotesState();
    } catch (error) {
      showMessage(
        error.message || "Could not connect to the server to load notes.",
        "error"
      );
      notesCount.textContent = "";
    } finally {
      loadingMessage.hidden = true;
    }
  }

  async function handleSaveNote(event) {
    event.preventDefault();

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {
      const response = await fetch("/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: noteInput.value }),
      });

      const data = await response.json();

      if (!response.ok) {
        showMessage(data.error || "Could not save your note.", "error");
        return;
      }

      // Add the newly saved note to the top so newest appears first
      const newCard = createNoteCard(data);
      notesList.prepend(newCard);
      updateNotesState();

      noteInput.value = "";
      noteInput.focus();
      showMessage("Note saved successfully.", "success");
    } catch (error) {
      showMessage(
        "Network error while saving the note. Please try again.",
        "error"
      );
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save Note";
    }
  }

  noteForm.addEventListener("submit", handleSaveNote);
  loadNotes();
});
