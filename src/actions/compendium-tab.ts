import { action, DidReceiveSettingsEvent, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";

import { DEFAULT_COMPENDIUM_URL, showCompendiumTab, startCompendiumLink } from "../lib/compendium-link";
import { compendiumKeyImage, resolveCompendiumKey } from "../lib/compendium-tabs";
import { CompendiumTabSettings } from "../types/action-settings";

/**
 * Compendium Tab: opens one tab of the Dungeon Master Compendium (picked in
 * the key's settings), or one rule in its Rules Glossary. If a Compendium page is open, it switches to the tab;
 * otherwise the Compendium opens in the browser on it.
 */
@action({
  UUID: "com.avtt-unseen-servent-plugin.avtt-unseen-servant-plugin.compendium-tab",
})
export class CompendiumTabAction extends SingletonAction<CompendiumTabSettings> {
  constructor() {
    super();
    startCompendiumLink();
  }

  private async drawKey(
    event: WillAppearEvent<CompendiumTabSettings> | DidReceiveSettingsEvent<CompendiumTabSettings>,
  ): Promise<void> {
    if (!event.action.isKey()) return;
    const settings = event.payload.settings ?? {};
    await event.action.setImage(compendiumKeyImage(resolveCompendiumKey(settings.tab, settings.rule).key, settings.label));
  }

  override onWillAppear(event: WillAppearEvent<CompendiumTabSettings>): Promise<void> {
    return this.drawKey(event);
  }

  override onDidReceiveSettings(event: DidReceiveSettingsEvent<CompendiumTabSettings>): Promise<void> {
    return this.drawKey(event);
  }

  override async onKeyDown(event: KeyDownEvent<CompendiumTabSettings>): Promise<void> {
    const settings = event.payload.settings ?? {};
    const { route } = resolveCompendiumKey(settings.tab, settings.rule);
    try {
      await showCompendiumTab(route, settings.url?.trim() || DEFAULT_COMPENDIUM_URL);
      await event.action.showOk();
    } catch (error) {
      console.error("Could not open the Compendium tab:", error);
      await event.action.showAlert();
    }
  }
}
