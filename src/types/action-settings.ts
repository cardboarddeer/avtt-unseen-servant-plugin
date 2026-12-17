export type MarkerSettings = {
  color?: string;
  text?: string;
};

export type PlayerInfoPopupSettings = {
  label?: string;
  title?: string;
  image?: string;
  zoomEnabled?: boolean;
};

export type JournalNoteSettings = {
  noteId?: string;
  // The entry's title when it was picked from the dropdown.
  noteTitle?: string;
  label?: string;
};

export type RollSettings = {
  expression?: string;

  diceType?:
    | "d4"
    | "d6"
    | "d8"
    | "d10"
    | "d12"
    | "d20"
    | "d100";

  numberOfDice?: number | string;
  promptForNumberOfDice?: boolean;

  bonus?: number | string;
  promptForBonus?: boolean;

  rollMode?:
    | "normal"
    | "advantage"
    | "disadvantage"
    | "prompt";

  // On a Stream Deck+ dial with Roll Mode set to "prompt": the mode picked
  // last time, so the next roll's mode step starts there.
  lastPromptRollMode?:
    | "normal"
    | "advantage"
    | "disadvantage";

  rollType?: string;
  action?: string;
  damageType?: string;
};

export type RollSelectedFormulaSettings = {
  formula?: string;
  label?: string;
  rollType?:
    | "to hit"
    | "damage"
    | "save"
    | "check"
    | "heal"
    | "reroll"
    | "initiative"
    | "attack"
    | "roll"
    | "recharge";
};

export type GameLogMessageSettings = {
  title?: string;
  text?: string;
  headerStyle?: string;
};

export type ConditionSettings = {
  /** promptConditions / promptMarkers: AboveVTT shows a checklist of the conditions, or of the Custom Markers on your marker buttons, to add and remove. */
  mode?: "condition" | "customMarker" | "clearMarkers" | "promptConditions" | "promptMarkers";
  condition?: string;
  markerColor?: string;
  markerText?: string;
  label?: string;
  /** Your own text for the condition's info box in AboveVTT (hover its icon on a token); a marker's goes by its color. */
  infoText?: string;
  /** Replaces the "Condition" tag in the info box's header ("Spell", "Class Feature", or your own). */
  infoTag?: string;
  /** Ask in AboveVTT for the rounds (Add / Add (Remove with Timer)) each time it adds the condition. */
  promptDuration?: boolean;
  /** Clear All Markers: pick on screen which conditions and markers to remove. */
  clearPrompt?: boolean;
  /** Rounds for AboveVTT's condition timer (blank = no timer); with promptDuration, the prompt's starting value. */
  duration?: string;
  /** With a duration: take the condition off when its timer runs out (instead of AboveVTT's red "expired" badge). */
  removeOnTurnStart?: boolean;
  /** When the timer drops by 1: the end (default) or start of the creature's turn; with promptDuration, the prompt's starting choice. */
  countAt?: "end" | "start";
};


export type AuraPresetSettings = {
  presetName?: string;
  preset?: {
    name?: string;
    aura1?: {
      feet?: string;
      color?: string;
    };
    aura2?: {
      feet?: string;
      color?: string;
    };
    animation?: string;
  };
  customAuraMask?: string;
  customAuraRotate?: boolean;
  label?: string;
};

export type LightValueSettings = {
  feet?: string;
  color?: string;
};

export type LightPresetSettings = {
  presetName?: string;

  preset?: {
    name?: string;
    light1?: LightValueSettings;
    light2?: LightValueSettings;
    blur?: string;
  };

  animationName?: string;

  animationPreset?: {
    name?: string;
    mask?: string;
    rotate?: boolean;
    rpm?: string;
  };

  customLightMask?: string;
  customLightRotate?: boolean;
  customLightRpm?: string;

  label?: string;
};

export type VisionTypeSettings = {
  sense?: "vision" | "truesight" | "devilsight";
  feet?: string;
  promptForFeet?: boolean;
  color?: string;
  label?: string;
};

export type TokenHpModifierSettings = {
  mode?: "damage" | "heal" | "tempHp";
  amount?: number;
  promptForAmount?: boolean;
  label?: string;
};

export type SpawnTokenSettings = {
  tokenPath?: string;
  tokenName?: string;
  count?: number;
  sizeOverride?: number | null;
  label?: string;
};


export type AoeControllerSettings = {
  shape?: "circle" | "square" | "cone" | "line";
  style?: string;
  size?: number;
  lineWidth?: number;
  promptForStyle?: boolean;
  promptForShape?: boolean;
  promptForSize?: boolean;
  promptForLineWidth?: boolean;
  name?: string;
  placement?: "selected" | "center";
  label?: string;
};


export type PcRollBuffSettings = {
  category?: string;
  buff?: string;
  buffLabel?: string;
  buffType?: "checkbox" | "select";
  value?: string;
  enabled?: boolean;
  label?: string;
};

export type PcRollSettingSettings = {
  setting?:
    | "versatile"
    | "crit"
    | "critRange"
    | "hitRoll"
    | "damageRoll"
    | "checkRoll"
    | "saveRoll";

  value?: string;
  promptForValue?: boolean;
  label?: string;
};

export type CompendiumTabSettings = {
  /** A COMPENDIUM_TABS id (src/lib/compendium-tabs.ts). */
  tab?: string;
  /** Rules Glossary only: the rule to open ("Grappling"); empty = just the tab. */
  rule?: string;
  /** Replaces the tab's name on the key; "|" starts a new line. */
  label?: string;
  /** Where the Compendium runs (default https://party-loot-tracker.vercel.app/). */
  url?: string;
};
