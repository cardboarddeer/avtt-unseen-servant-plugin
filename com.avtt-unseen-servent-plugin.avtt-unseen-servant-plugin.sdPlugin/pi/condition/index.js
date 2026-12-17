let websocket = null;
let uuid = null;
let actionInfo = null;

function getModeEl() {
  return document.getElementById("mode");
}

function getConditionEl() {
  return document.getElementById("condition");
}

function getMarkerColorEl() {
  return document.getElementById("markerColor");
}

function getMarkerTextEl() {
  return document.getElementById("markerText");
}

function getLabelEl() {
  return document.getElementById("label");
}

function getDurationEl() {
  return document.getElementById("duration");
}

function getInfoTagChoiceEl() {
  return document.getElementById("infoTagChoice");
}

function getInfoTagCustomEl() {
  return document.getElementById("infoTagCustom");
}

// The tag to save: a preset, your own (Custom…), or "" for the default.
function currentInfoTag() {
  const choice = getInfoTagChoiceEl().value;
  return choice === "__custom" ? getInfoTagCustomEl().value.trim() : choice;
}

function getInfoTextEl() {
  return document.getElementById("infoText");
}

function getPromptDurationEl() {
  return document.getElementById("promptDuration");
}

function getRemoveOnTurnStartEl() {
  return document.getElementById("removeOnTurnStart");
}

function getCountAtEl() {
  return document.getElementById("countAt");
}

function updateVisibility() {
  const mode = getModeEl().value;

  document.getElementById("conditionRow").classList.toggle("hidden", mode !== "condition");
  document.getElementById("customMarkerColorRow").classList.toggle("hidden", mode !== "customMarker");
  document.getElementById("customMarkerTextRow").classList.toggle("hidden", mode !== "customMarker");

  const clearMarkers = mode === "clearMarkers";
  // Ask on Screen: the prompt picks the conditions; one Info Text can't
  // cover them all, and the prompt always asks for the timer.
  const promptConditions = mode === "promptConditions" || mode === "promptMarkers";
  const noInfo = clearMarkers || promptConditions;
  document.getElementById("clearPromptRow").classList.toggle("hidden", !clearMarkers);
  document.getElementById("infoTextRow").classList.toggle("hidden", noInfo);
  document.getElementById("infoTagRow").classList.toggle("hidden", noInfo);
  document.getElementById("infoTagCustomRow").classList.toggle("hidden", noInfo || getInfoTagChoiceEl().value !== "__custom");

  // Auto Remove only means something with a timer.
  const hasDuration = parseInt(getDurationEl().value, 10) > 0;
  // With Ask for Duration, the prompt's buttons choose Auto Remove.
  const asks = getPromptDurationEl().checked && !promptConditions;
  getPromptDurationEl().disabled = clearMarkers || promptConditions;
  getDurationEl().disabled = clearMarkers;
  getDurationEl().placeholder = asks ? "Prompt starts blank" : "No timer";
  document.getElementById("removeOnTurnStart").disabled = clearMarkers || asks || !hasDuration;
  // With Ask for Duration, this is the prompt's starting choice.
  getCountAtEl().disabled = clearMarkers || (!asks && !promptConditions && !hasDuration);
}

function connectElgatoStreamDeckSocket(inPort, inUUID, inRegisterEvent, inInfo, inActionInfo) {
  uuid = inUUID;
  actionInfo = JSON.parse(inActionInfo);

  websocket = new WebSocket("ws://127.0.0.1:" + inPort);

  websocket.onopen = function () {
    websocket.send(JSON.stringify({
      event: inRegisterEvent,
      uuid
    }));

    const settings = actionInfo.payload.settings || {};

    getModeEl().value = settings.mode || "condition";
    getConditionEl().value = settings.condition || "Prone";
    getMarkerColorEl().value = settings.markerColor || "#ff0000";
    getMarkerTextEl().value = settings.markerText || "";
    getLabelEl().value = settings.label || "";
    getDurationEl().value = settings.duration || "";
    getPromptDurationEl().checked = settings.promptDuration === true;
    getInfoTextEl().value = settings.infoText || "";
    const tag = settings.infoTag || "";
    const preset = [...getInfoTagChoiceEl().options].some(o => o.value === tag && tag !== "__custom");
    getInfoTagChoiceEl().value = preset ? tag : "__custom";
    getInfoTagCustomEl().value = preset ? "" : tag;
    getRemoveOnTurnStartEl().checked = settings.removeOnTurnStart === true;
    document.getElementById("clearPrompt").checked = settings.clearPrompt === true;
    getCountAtEl().value = settings.countAt === "start" ? "start" : "end";

    updateVisibility();
  };
}

function saveSettings() {
  if (!websocket || !uuid) return;

  websocket.send(JSON.stringify({
    event: "setSettings",
    context: uuid,
    payload: {
      mode: getModeEl().value,
      condition: getConditionEl().value,
      markerColor: getMarkerColorEl().value,
      markerText: getMarkerTextEl().value,
      label: getLabelEl().value,
      duration: getDurationEl().value,
      promptDuration: getPromptDurationEl().checked,
      infoText: getInfoTextEl().value,
      infoTag: currentInfoTag(),
      removeOnTurnStart: getRemoveOnTurnStartEl().checked,
      countAt: getCountAtEl().value,
      clearPrompt: document.getElementById("clearPrompt").checked
    }
  }));

  updateVisibility();
}

getModeEl().addEventListener("change", saveSettings);
getConditionEl().addEventListener("change", saveSettings);
getMarkerColorEl().addEventListener("change", saveSettings);
getMarkerTextEl().addEventListener("input", saveSettings);
getLabelEl().addEventListener("input", saveSettings);
getDurationEl().addEventListener("input", saveSettings);
getPromptDurationEl().addEventListener("change", saveSettings);
getInfoTextEl().addEventListener("input", saveSettings);
getInfoTagChoiceEl().addEventListener("change", saveSettings);
getInfoTagCustomEl().addEventListener("input", saveSettings);
getRemoveOnTurnStartEl().addEventListener("change", saveSettings);
getCountAtEl().addEventListener("change", saveSettings);
document.getElementById("clearPrompt").addEventListener("change", saveSettings);
