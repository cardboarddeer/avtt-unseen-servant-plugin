import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";

import streamDeck from "@elgato/streamdeck";

/**
 * The link between "Compendium Tab" keys and the Dungeon Master Compendium
 * web app (party-loot-tracker, src/stream-deck-link.ts).
 *
 * A small server on 127.0.0.1:3013 that each open Compendium page stays
 * connected to (Server-Sent Events). A key press sends the open pages the
 * route to show, and brings the Compendium's window to the front. With no
 * page connected, the key opens the Compendium with ?tab=<route> so it
 * starts on that page: in its installed Chrome app window when there is one
 * (Chrome's "Install page as app", found by its address), otherwise in a
 * Chrome tab.
 */
const PORT = 3013;
export const DEFAULT_COMPENDIUM_URL = "https://party-loot-tracker.vercel.app/";
const CHROME = "com.google.Chrome";

const pages = new Set<http.ServerResponse>();
let started = false;

function start(): void {
  if (started) return;
  started = true;

  const server = http.createServer((req, res) => {
    // The Compendium is served from elsewhere (Vercel, or Vite on another
    // port), so allow it in. Chrome asks before a website may reach this
    // computer's own address; the Private-Network header answers that check.
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" }).end();
      return;
    }
    if (req.method === "GET" && req.url === "/compendium/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write(": connected\n\n");
      pages.add(res);
      req.on("close", () => pages.delete(res));
      return;
    }
    res.writeHead(404).end();
  });

  server.on("error", (error) => {
    streamDeck.logger.error(`Compendium link: could not listen on port ${PORT}:`, error);
  });
  server.listen(PORT, "127.0.0.1");

  // Keep idle connections from being dropped.
  setInterval(() => {
    for (const page of pages) page.write(": ping\n\n");
  }, 25_000).unref();
}

const run = (command: string, args: string[]): Promise<string> =>
  new Promise((resolve, reject) => {
    execFile(command, args, (error, stdout) => (error ? reject(error) : resolve(String(stdout))));
  });

/** A Chrome app installed from a website (in ~/Applications/Chrome Apps). */
type ChromeApp = { appId: string; bundle: string; bundleId: string };

// The installed Chrome app whose address is on the same site as `url`
// (looked up once per address; Chrome keeps the details in each app's Info.plist).
const appLookups = new Map<string, Promise<ChromeApp | null>>();
function findChromeApp(url: URL): Promise<ChromeApp | null> {
  if (process.platform !== "darwin") return Promise.resolve(null);
  const lookup =
    appLookups.get(url.origin) ??
    (async () => {
      for (const folder of ["Chrome Apps.localized", "Chrome Apps"]) {
        const dir = path.join(os.homedir(), "Applications", folder);
        const names = await readdir(dir).catch(() => [] as string[]);
        for (const name of names.filter((n) => n.endsWith(".app"))) {
          const bundle = path.join(dir, name);
          try {
            const info = JSON.parse(await run("plutil", ["-convert", "json", "-o", "-", path.join(bundle, "Contents", "Info.plist")]));
            if (info.CrAppModeShortcutID && new URL(info.CrAppModeShortcutURL).origin === url.origin) {
              return { appId: info.CrAppModeShortcutID, bundle, bundleId: info.CFBundleIdentifier };
            }
          } catch {
            // Not a Chrome app, or no address.
          }
        }
      }
      return null;
    })();
  appLookups.set(url.origin, lookup);
  // Look again next time if it wasn't found (it may be installed later).
  void lookup.then((app) => app || appLookups.delete(url.origin));
  return lookup;
}

// Whether the Chrome app has a window open (its small launcher program runs while it does).
async function isAppRunning(app: ChromeApp): Promise<boolean> {
  try {
    await run("pgrep", ["-f", path.join(app.bundle, "Contents", "MacOS", "app_mode_loader")]);
    return true;
  } catch {
    return false;
  }
}

// Opens the Compendium at `url`: in its Chrome app window when it's installed
// as one, otherwise in Chrome (or, off the Mac, the default browser).
async function openCompendium(url: URL): Promise<void> {
  if (process.platform === "win32") {
    await run("cmd", ["/c", "start", '""', url.toString().replace(/&/g, "^&")]);
    return;
  }
  const app = await findChromeApp(url);
  if (app) {
    // Chrome passes this on to the already running Chrome, which opens the
    // app's window straight at the address.
    await run("open", ["-n", "-b", CHROME, "--args", `--app-id=${app.appId}`, `--app-launch-url-for-shortcuts-menu-item=${url}`]);
    return;
  }
  await run("open", ["-b", CHROME, url.toString()]).catch(() => run("open", [url.toString()]));
}

// Brings the open Compendium to the front after a key switched its tab.
async function bringToFront(url: URL): Promise<void> {
  if (process.platform !== "darwin") return;
  const app = await findChromeApp(url);
  await run("open", ["-b", app && (await isAppRunning(app)) ? app.bundleId : CHROME]).catch(() => undefined);
}

/**
 * Shows `route` ("#/spells") in the open Compendium pages, or opens the
 * Compendium at `baseUrl` on that page when none is open.
 */
export async function showCompendiumTab(route: string, baseUrl: string): Promise<"switched" | "opened"> {
  start();
  const url = new URL(baseUrl || DEFAULT_COMPENDIUM_URL);
  url.hash = "";
  if (pages.size) {
    const message = `data: ${JSON.stringify({ route })}\n\n`;
    for (const page of pages) page.write(message);
    await bringToFront(url);
    return "switched";
  }
  url.searchParams.set("tab", route);
  await openCompendium(url);
  return "opened";
}

/** Starts the server early, so pages already open can connect before the first press. */
export function startCompendiumLink(): void {
  start();
}
