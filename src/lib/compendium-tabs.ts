/**
 * The Dungeon Master Compendium's tabs a "Compendium Tab" key can open, in
 * the order of the key's dropdown (pi/compendium-tab/index.html lists the
 * same ids). `route` is the Compendium's own address for the page
 * (party-loot-tracker src/nav.ts and main.ts); `lines` is how the name is
 * split on the key, and `sub` an optional smaller second label.
 */
export type CompendiumTab = {
  id: string;
  route: string;
  lines: string[];
  sub?: string;
};

export const COMPENDIUM_TABS: CompendiumTab[] = [
  { id: "dm-screen", route: "#/", lines: ["DM", "Screen"] },
  { id: "items", route: "#/items", lines: ["Items"] },
  { id: "bestiary", route: "#/bestiary", lines: ["Bestiary"] },
  { id: "spells", route: "#/spells", lines: ["Spells"] },
  { id: "classes", route: "#/classes", lines: ["Classes"] },
  { id: "backgrounds", route: "#/backgrounds", lines: ["Back-", "grounds"] },
  { id: "species", route: "#/species", lines: ["Species"] },
  { id: "feats", route: "#/feats", lines: ["Feats"] },
  { id: "deities", route: "#/deities", lines: ["Deities"] },
  { id: "cosmology", route: "#/cosmology", lines: ["Planes of", "Existence"] },
  { id: "glossary", route: "#/glossary", lines: ["Rules"] },
  { id: "conditions", route: "#/conditions", lines: ["Conditions"], sub: "& Statuses" },
  { id: "weapons", route: "#/weapons", lines: ["Weapons"] },
  { id: "armor", route: "#/armor", lines: ["Armor"] },
  { id: "loot", route: "#/loot", lines: ["Party", "Loot"] },
  { id: "random-items", route: "#/random-items", lines: ["Random", "Magic Items"] },
  { id: "random-items-dmg", route: "#/random-items/dmg", lines: ["DMG", "Tables"], sub: "Random Items" },
  { id: "random-items-all", route: "#/random-items/all", lines: ["All", "Items"], sub: "Random Items" },
  { id: "random-items-scrolls", route: "#/random-items/scrolls", lines: ["Spell", "Scrolls"], sub: "Random Items" },
  { id: "random-items-potions", route: "#/random-items/potions", lines: ["Potions"], sub: "Random Items" },
  { id: "sane-prices", route: "#/sane-prices", lines: ["Magic Item", "Prices"] },
  { id: "heliana", route: "#/heliana", lines: ["Heliana's", "Calculator"] },
  { id: "heliana-harvesting", route: "#/heliana/harvesting", lines: ["Harvesting"], sub: "Heliana's" },
  { id: "heliana-cooking", route: "#/heliana/cooking", lines: ["Cooking"], sub: "Heliana's" },
  { id: "heliana-enchanting", route: "#/heliana/enchanting", lines: ["Enchanting"], sub: "Heliana's" },
];

export const DEFAULT_TAB_ID = "dm-screen";

export function findCompendiumTab(id: string | undefined): CompendiumTab {
  return COMPENDIUM_TABS.find((t) => t.id === id) ?? COMPENDIUM_TABS.find((t) => t.id === DEFAULT_TAB_ID)!;
}

/** Tabs whose key can open one entry in them (a rule in the Rules tab). */
export const tabTakesRule = (tab: CompendiumTab) => tab.id === "glossary";

/**
 * What a key opens: the tab, or for the Rules tab with a rule picked,
 * that rule ("#/glossary/Opportunity%20Attack") and a key showing its name.
 */
export function resolveCompendiumKey(tabId: string | undefined, rule: string | undefined): { route: string; key: CompendiumTab } {
  const tab = findCompendiumTab(tabId);
  const name = rule?.trim().replace(/\s*\[[^\]]+\]$/, ""); // "Cone [Area of Effect]" -> "Cone"
  if (!tabTakesRule(tab) || !rule?.trim() || !name) return { route: tab.route, key: tab };
  return {
    route: `${tab.route}/${encodeURIComponent(rule.trim())}`,
    key: { ...tab, lines: wrapWords(name, 11), sub: "Rules" },
  };
}

// Splits a name into up to 3 lines of about `width` letters, at spaces.
function wrapWords(text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.length > 3 ? [...lines.slice(0, 2), lines.slice(2).join(" ")] : lines;
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/**
 * The key's picture (144×144), in the Compendium's colors: dark leather
 * panel, bronze frame, the tab name in gold. `customLabel` (from the key's
 * settings) replaces the name; "|" starts a new line.
 */
export function compendiumKeySvg(tab: CompendiumTab, customLabel?: string): string {
  const lines = (customLabel?.trim() ? customLabel.split("|") : tab.lines).map((l) => l.trim()).filter(Boolean).slice(0, 3);
  const sub = customLabel?.trim() ? undefined : tab.sub;
  const longest = Math.max(...lines.map((l) => l.length), 1);
  // Big for one short word, smaller as lines get longer or more numerous:
  // a bold serif letter is about 0.64 of the font size wide, and the text
  // has to fit inside the 110px between the frame's edges.
  const size = Math.min(lines.length === 1 ? 30 : 26, Math.floor(110 / (longest * 0.64)), lines.length === 3 ? 20 : 99);
  const lineGap = size * 1.12;
  const blockHeight = lineGap * (lines.length - 1) + (sub ? 22 : 0);
  const firstY = 84 - blockHeight / 2 + size * 0.35;
  const text = lines
    .map((line, i) => `<text x="72" y="${(firstY + i * lineGap).toFixed(1)}" font-size="${size}">${escapeXml(line)}</text>`)
    .join("");
  const subText = sub
    ? `<text x="72" y="${(firstY + (lines.length - 1) * lineGap + 22).toFixed(1)}" font-size="13" fill="#ece0c8" font-weight="normal" letter-spacing="0.5">${escapeXml(sub)}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
  <defs>
    <radialGradient id="bg" cx="50%" cy="0%" r="110%">
      <stop offset="0%" stop-color="#33261a"/>
      <stop offset="65%" stop-color="#1c150e"/>
      <stop offset="100%" stop-color="#120d09"/>
    </radialGradient>
  </defs>
  <rect width="144" height="144" fill="url(#bg)"/>
  <rect x="6" y="6" width="132" height="132" rx="14" fill="none" stroke="#8a6a3d" stroke-width="2.5"/>
  <rect x="11" y="11" width="122" height="122" rx="10" fill="none" stroke="#6b5333" stroke-width="1" opacity="0.7"/>
  <text x="72" y="30" font-family="Georgia, 'Times New Roman', serif" font-size="11" fill="#a8916f" text-anchor="middle" letter-spacing="2.5">COMPENDIUM</text>
  <path d="M40 38 H66 L72 34 L78 38 H104" fill="none" stroke="#8a6a3d" stroke-width="1.5"/>
  <g font-family="Georgia, 'Times New Roman', serif" font-weight="bold" fill="#d4a24c" text-anchor="middle">${text}${subText}</g>
</svg>`;
}

export function compendiumKeyImage(tab: CompendiumTab, customLabel?: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(compendiumKeySvg(tab, customLabel)).toString("base64")}`;
}
