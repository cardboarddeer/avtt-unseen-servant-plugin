import { action, DidReceiveSettingsEvent, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { sendAVTTCommand } from "../lib/avtt-client";
import { AVTT_COMMANDS } from "../lib/avtt-commands";
import { ConditionSettings } from "../types/action-settings";
import { getConditionIconPath } from "../lib/condition-icons";
import { markerShade, readMarkerButtons } from "../lib/custom-markers";

function getSelectedStatus(settings: ConditionSettings): string {
  if (settings.mode === "clearMarkers") {
    return "Clear Markers";
  }

  if (settings.mode === "promptConditions") {
    return "Conditions?";
  }

  if (settings.mode === "promptMarkers") {
    return "Markers?";
  }

  if (settings.mode === "customMarker") {
    return settings.markerText?.trim() || "Custom Marker";
  }

  return settings.condition || "Prone";
}

function getButtonTitle(settings: ConditionSettings, status: string): string {
  return settings.label || status;
}

function darkenHexColor(color: string, amount = 0.5): string {
  const hex = color.replace("#", "");

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return "#770000";
  }

  const r = Math.round(parseInt(hex.slice(0, 2), 16) * amount);
  const g = Math.round(parseInt(hex.slice(2, 4), 16) * amount);
  const b = Math.round(parseInt(hex.slice(4, 6), 16) * amount);

  return `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`;
}

function getMarkerButtonImage(color: string): string {
  const buttonColor = darkenHexColor(color || "#ff0000", 0.5);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
      <rect width="144" height="144" fill="${buttonColor}" />
    </svg>
  `;

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

@action({ UUID: "com.avtt-unseen-servent-plugin.avtt-unseen-servant-plugin.condition" })
export class ConditionAction extends SingletonAction<ConditionSettings> {
  private async updateButtonAppearance(ev: WillAppearEvent<ConditionSettings> | KeyDownEvent<ConditionSettings> | DidReceiveSettingsEvent<ConditionSettings>): Promise<void> {
    const settings = ev.payload.settings;
    const status = getSelectedStatus(settings);

    await ev.action.setTitle(getButtonTitle(settings, status));

    const icon = settings.mode === "customMarker"
      ? getMarkerButtonImage(settings.markerColor || "#ff0000")
      : settings.mode === "clearMarkers" || settings.mode === "promptConditions" || settings.mode === "promptMarkers"
        ? ""
        : getConditionIconPath(status);

    await ev.action.setImage(icon || "");
  }

  override async onWillAppear(ev: WillAppearEvent<ConditionSettings>): Promise<void> {
    await this.updateButtonAppearance(ev);
  }

  override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<ConditionSettings>): Promise<void> {
    await this.updateButtonAppearance(ev);
  }

  override async onKeyDown(ev: KeyDownEvent<ConditionSettings>): Promise<void> {
    const settings = ev.payload.settings;
    const status = getSelectedStatus(settings);

    if (settings.mode === "clearMarkers") {
      await sendAVTTCommand({
        command: AVTT_COMMANDS.CLEAR_MARKERS,
        prompt: settings.clearPrompt === true
      });
    } else if (settings.mode === "promptConditions" || settings.mode === "promptMarkers") {
      // AboveVTT shows a checklist to add and remove: the conditions and
      // statuses, or the Custom Markers on all your marker buttons. The
      // button's timer settings fill in its timer for the ones added.
      await sendAVTTCommand({
        command: AVTT_COMMANDS.TOGGLE_CONDITION,
        mode: settings.mode,
        ...(settings.mode === "promptMarkers" ? { markers: await readMarkerButtons() } : {}),
        duration: parseInt(String(settings.duration ?? ""), 10) > 0 ? parseInt(String(settings.duration), 10) : undefined,
        removeOnTurnStart: settings.removeOnTurnStart === true,
        countAt: settings.countAt === "start" ? "start" : "end"
      });
    } else {
      await sendAVTTCommand({
        command: AVTT_COMMANDS.TOGGLE_CONDITION,
        mode: settings.mode || "condition",
        condition: status,
        // Its own shade of the color, so markers sharing a color can both
        // be on a token (see markerShade).
        markerColor: settings.mode === "customMarker"
          ? markerShade(settings.markerColor || "#ff0000", settings.markerText?.trim() || status)
          : settings.markerColor || "#ff0000",
        markerText: settings.markerText?.trim() || status,
        duration: parseInt(String(settings.duration ?? ""), 10) > 0 ? parseInt(String(settings.duration), 10) : undefined,
        removeOnTurnStart: settings.removeOnTurnStart === true,
        countAt: settings.countAt === "start" ? "start" : "end",
        promptDuration: settings.promptDuration === true,
        infoText: settings.infoText?.trim() || undefined,
        infoTag: settings.infoTag?.trim() || undefined,
        // A marker's info box is titled with its color in AboveVTT; this
        // (the Button Label, else the marker's text) replaces it.
        infoTitle: settings.label?.replace(/\|/g, " ").replace(/\s+/g, " ").trim() || undefined
      });
    }

    await this.updateButtonAppearance(ev);
  }
}
