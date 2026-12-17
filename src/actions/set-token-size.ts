import {
  action,
  KeyDownEvent,
  SingletonAction
} from "@elgato/streamdeck";

import { sendAVTTCommand } from "../lib/avtt-client";
import { AVTT_COMMANDS } from "../lib/avtt-commands";

type Settings = {
  /** Squares (0.5-4), or one size up / down per token, or pick on screen. */
  size?: number | "increase" | "decrease" | "prompt";
};

const STEPS = ["increase", "decrease", "prompt"];

@action({
  UUID: "com.avtt-unseen-servent-plugin.avtt-unseen-servant-plugin.set-token-size"
})
export class SetTokenSizeAction extends SingletonAction<Settings> {

  override async onKeyDown(ev: KeyDownEvent<Settings>): Promise<void> {
    const setting = ev.payload.settings.size;
    const size = STEPS.includes(String(setting)) ? setting : Number(setting ?? 1);

    await sendAVTTCommand({
      command: AVTT_COMMANDS.SET_SELECTED_TOKEN_SIZE,
      size
    });
  }
}
