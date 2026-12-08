let websocket = null;
let uuid = null;

const FIELDS = ["tab", "rule", "label", "url"];

// Rule suggestions for the Rules Glossary: the Compendium's rules and actions,
// from the local 5etools server it uses. Loaded once, the first time the
// Rules Glossary is picked. The 2024 rules come first, then other books'.
const FIVETOOLS = "http://127.0.0.1:8420";
let rulesLoaded = false;

async function loadRuleNames() {
  if (rulesLoaded) return;
  rulesLoaded = true;
  try {
    const [rules, actions] = await Promise.all([
      fetch(FIVETOOLS + "/data/variantrules.json").then((r) => r.json()),
      fetch(FIVETOOLS + "/data/actions.json").then((r) => r.json())
    ]);
    const entries = [...(rules.variantrule || []), ...(actions.action || [])];
    const newest = (e) => (e.source === "XPHB" ? 0 : 1);
    const names = [...new Set(
      entries
        .sort((a, b) => newest(a) - newest(b) || a.name.localeCompare(b.name))
        .map((e) => e.name)
    )];
    document.getElementById("rule-names").replaceChildren(
      ...names.map((name) => Object.assign(document.createElement("option"), { value: name }))
    );
  } catch {
    rulesLoaded = false;
    document.getElementById("rule-hint").textContent =
      "Couldn't load the rule list (is the 5etools server running?). You can still type a rule's name.";
  }
}

// The Rule box only shows for the Rules Glossary.
function updateRuleField() {
  const isGlossary = field("tab").value === "glossary";
  document.getElementById("rule-field").hidden = !isGlossary;
  if (isGlossary) loadRuleNames();
}
const field = (id) => document.getElementById(id);

function loadSettings(settings = {}) {
  field("tab").value = settings.tab || "dm-screen";
  field("rule").value = settings.rule || "";
  field("label").value = settings.label || "";
  field("url").value = settings.url || "";
  updateRuleField();
}

function saveSettings() {
  if (!websocket || !uuid) {
    return;
  }

  websocket.send(
    JSON.stringify({
      event: "setSettings",
      context: uuid,
      payload: {
        tab: field("tab").value,
        rule: field("tab").value === "glossary" ? field("rule").value.trim() : "",
        label: field("label").value.trim(),
        url: field("url").value.trim()
      }
    })
  );
}

function connectElgatoStreamDeckSocket(inPort, inUuid, inRegisterEvent, inInfo, inActionInfo) {
  uuid = inUuid;
  websocket = new WebSocket("ws://127.0.0.1:" + inPort);

  websocket.onopen = () => {
    websocket.send(JSON.stringify({ event: inRegisterEvent, uuid: inUuid }));
    const actionInfo = JSON.parse(inActionInfo || "{}");
    loadSettings(actionInfo.payload?.settings || {});
  };
}

window.connectElgatoStreamDeckSocket = connectElgatoStreamDeckSocket;

window.addEventListener("DOMContentLoaded", () => {
  FIELDS.forEach((id) => {
    field(id).addEventListener("input", saveSettings);
    field(id).addEventListener("change", saveSettings);
  });
  field("tab").addEventListener("change", updateRuleField);
  loadSettings({});
});
