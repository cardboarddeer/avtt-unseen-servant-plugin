let websocket = null;
let uuid = null;
let allNotes = [];
// The entry this button opens, as saved (shown even before a refresh).
let current = { noteId: "", noteTitle: "", label: "Journal" };

function el(id) {
  return document.getElementById(id);
}

function noteName(note) {
  return note.path || note.title || note.id;
}

function renderNotes() {
  const select = el("noteSelect");
  const search = el("noteSearch").value.trim().toLowerCase();

  select.innerHTML = "";

  const matches = allNotes.filter(note =>
    !search || noteName(note).toLowerCase().includes(search)
  );

  // Keep the saved entry selectable even if it isn't in the list (not
  // refreshed yet, filtered out, or deleted in AboveVTT).
  if (current.noteId && !matches.some(note => note.id === current.noteId)) {
    const known = allNotes.find(note => note.id === current.noteId);
    const option = document.createElement("option");
    option.value = current.noteId;
    option.textContent = known
      ? noteName(known)
      : allNotes.length
        ? `${current.noteTitle || current.noteId} (not found in AboveVTT)`
        : current.noteTitle || current.noteId;
    select.appendChild(option);
  }

  if (!matches.length && !current.noteId) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = allNotes.length
      ? "No matching entries"
      : "Click Refresh Journal";
    select.appendChild(option);
    return;
  }

  if (!current.noteId) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Choose an entry…";
    select.appendChild(option);
  }

  matches.forEach(note => {
    const option = document.createElement("option");
    option.value = note.id;
    option.textContent = noteName(note) + (note.player ? " (shared)" : "");
    select.appendChild(option);
  });

  select.value = current.noteId;
}

function saveSettings() {
  if (!websocket || !uuid) return;

  current.noteId = el("noteId").value.trim();
  current.label = el("label").value.trim();

  websocket.send(JSON.stringify({
    event: "setSettings",
    context: uuid,
    payload: {
      noteId: current.noteId,
      noteTitle: current.noteTitle,
      label: current.label
    }
  }));
}

function chooseNote() {
  const id = el("noteSelect").value;
  if (!id) return;

  const note = allNotes.find(n => n.id === id);
  const oldTitle = current.noteTitle;
  current.noteTitle = note?.title || current.noteTitle;
  el("noteId").value = id;

  // Name the button after the entry, unless a custom label was typed.
  const label = el("label").value.trim();
  if (note && (!label || label === "Journal" || label === oldTitle)) {
    el("label").value = note.title;
  }

  saveSettings();
}

async function refreshNotes() {
  const status = el("refreshStatus");
  try {
    const response = await fetch("http://localhost:3000/journal-notes");
    const data = await response.json();
    allNotes = Array.isArray(data.notes) ? data.notes : [];
    status.textContent = allNotes.length
      ? `${allNotes.length} entries found.`
      : "No entries yet. Is AboveVTT open in Chrome? Try again in a few seconds.";
  } catch (error) {
    console.error("Failed to refresh journal entries:", error);
    status.textContent = "Couldn't reach the AVTT bridge (localhost:3000).";
  }
  renderNotes();
}

function connectElgatoStreamDeckSocket(
  inPort,
  inUuid,
  inRegisterEvent,
  inInfo,
  inActionInfo
) {
  uuid = inUuid;
  websocket = new WebSocket("ws://127.0.0.1:" + inPort);

  websocket.onopen = () => {
    websocket.send(JSON.stringify({ event: inRegisterEvent, uuid: inUuid }));

    const settings = JSON.parse(inActionInfo || "{}").payload?.settings || {};
    current = {
      noteId: settings.noteId || "",
      noteTitle: settings.noteTitle || "",
      label: settings.label || "Journal"
    };
    el("noteId").value = current.noteId;
    el("label").value = current.label;
    renderNotes();
  };
}

window.connectElgatoStreamDeckSocket = connectElgatoStreamDeckSocket;

el("noteSearch").addEventListener("input", renderNotes);
el("noteSelect").addEventListener("change", chooseNote);
el("refreshNotes").addEventListener("click", refreshNotes);
el("label").addEventListener("input", saveSettings);
el("noteId").addEventListener("input", () => {
  // Typed by hand: the saved title no longer matches.
  current.noteTitle = "";
  saveSettings();
  renderNotes();
});

renderNotes();
