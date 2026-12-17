import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const CONDITION_ACTION_UUID = "com.avtt-unseen-servent-plugin.avtt-unseen-servant-plugin.condition";

/**
 * AboveVTT tells custom markers apart by color alone, so a token can only
 * carry one marker per color. Each marker gets its own shade of its
 * button's color instead, worked out from its text: up to 15 steps per
 * channel (toward the middle), so it looks the same but no longer
 * replaces other markers of that color. The same text always gets the
 * same shade, so a button keeps finding (and removing) its own marker.
 */
export function markerShade(color: string, text: string): string {
  const hex = String(color || "").replace("#", "");
  const label = String(text || "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(hex) || !label) return color;

  let hash = 0x811c9dc5;
  for (const ch of label) {
    hash ^= ch.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  const steps = [hash & 15, (hash >>> 4) & 15, (hash >>> 8) & 15];
  if (!steps[0] && !steps[1] && !steps[2]) steps[2] = 1;

  return "#" + [0, 2, 4]
    .map((at, i) => {
      const value = parseInt(hex.slice(at, at + 2), 16);
      const shaded = value >= 128 ? value - steps[i] : value + steps[i];
      return shaded.toString(16).padStart(2, "0");
    })
    .join("");
}

export type MarkerButton = {
  color: string;
  text: string;
  label?: string;
  infoText?: string;
  infoTag?: string;
  duration?: number;
  countAt?: "end" | "start";
  removeOnTurnStart?: boolean;
};

// Where Stream Deck keeps its profiles (one folder per page).
function profilesFolder(): string {
  return process.platform === "win32"
    ? join(process.env.APPDATA || join(homedir(), "AppData", "Roaming"), "Elgato", "StreamDeck", "ProfilesV3")
    : join(homedir(), "Library", "Application Support", "com.elgato.StreamDeck", "ProfilesV3");
}

async function listDirs(folder: string): Promise<string[]> {
  try {
    return (await readdir(folder, { withFileTypes: true }))
      .filter(entry => entry.isDirectory())
      .map(entry => join(folder, entry.name));
  } catch {
    return [];
  }
}

/**
 * Every Custom Marker condition button on every deck and page, once each
 * (by its shaded color), sorted by text. Read from Stream Deck's saved
 * profiles at each press, so new and changed buttons show up without a
 * restart. Empty if the files can't be read.
 */
export async function readMarkerButtons(): Promise<MarkerButton[]> {
  const markers = new Map<string, MarkerButton>();

  for (const profile of await listDirs(profilesFolder())) {
    for (const page of await listDirs(join(profile, "Profiles"))) {
      let manifest: any;
      try {
        manifest = JSON.parse(await readFile(join(page, "manifest.json"), "utf8"));
      } catch {
        continue;
      }

      for (const controller of manifest?.Controllers || []) {
        for (const action of Object.values<any>(controller?.Actions || {})) {
          const settings = action?.Settings || {};
          if (action?.UUID !== CONDITION_ACTION_UUID || settings.mode !== "customMarker") continue;

          const base = String(settings.markerColor || "#ff0000");
          const text = String(settings.markerText || "").trim() || "Custom Marker";
          const color = markerShade(base, text);
          if (markers.has(color)) continue;

          const duration = parseInt(String(settings.duration ?? ""), 10);
          markers.set(color, {
            color,
            text,
            label: String(settings.label || "").replace(/\|/g, " ").replace(/\s+/g, " ").trim() || undefined,
            infoText: String(settings.infoText || "").trim() || undefined,
            infoTag: String(settings.infoTag || "").trim() || undefined,
            duration: duration > 0 ? duration : undefined,
            countAt: settings.countAt === "start" ? "start" : "end",
            removeOnTurnStart: settings.removeOnTurnStart === true
          });
        }
      }
    }
  }

  // Sorted by the words, not the leading emoji.
  const sortKey = (marker: MarkerButton) => marker.text.replace(/^[^\p{L}\p{N}]+/u, "").toLowerCase();
  return [...markers.values()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
}
