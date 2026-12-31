import { NEWEST_FIRST } from './newestFirst.ts'

export interface ForgeRule {
  name: string
  /** Any of these wakes the rule. "welcom*" matches welcome and welcoming. Empty means always. */
  words: string[]
  /** Any of these keeps it quiet. */
  unless: string[]
  /** Look at the newest message only, or everything inside the depth. */
  scope: 'last' | 'recent'
  /** Stay quiet until the chat has this many messages. */
  from: number
  /** Only on every Nth message. 1 is every message. */
  every: number
  note: string
}

export interface ForgeScript {
  name: string
  depth: number
  maxTokens: number
  rules: ForgeRule[]
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, Math.round(Number.isFinite(value) ? value : low)))

/** "rain, storm*" -> ["rain", "storm*"] */
export function toWords(text: string): string[] {
  return [...new Set(text.split(/[,\n]/).map((word) => word.trim().toLowerCase()).filter((word) => word.replace(/\*/g, '')))]
}

/** Keeps a name from closing the comment or the marker it is written into. */
const plain = (text: string) => text.replace(/[^\p{L}\p{N} '_-]/gu, '').trim() || 'My Script'

/** Writes an Advanced script. Your words only ever go in as data, never as code. */
export function forge(input: ForgeScript): string {
  const name = plain(input.name)
  const rules = input.rules
    .filter((rule) => rule.note.trim())
    .map((rule) => ({
      name: rule.name.trim(),
      words: rule.words,
      unless: rule.unless,
      scope: rule.scope,
      from: clamp(rule.from, 0, 100000),
      every: clamp(rule.every, 1, 1000),
      note: rule.note.trim(),
    }))
  if (!rules.length) return ''

  return `"use worker";

/*
 * ${name} (JanitorAI script)
 * Made with The Forge.
 */

context.character = context.character || {};
context.chat = context.chat || {};
context.character.scenario = context.character.scenario || "";

const CONFIG = {
  // Set Message Depth to this too.
  HISTORY_DEPTH: ${clamp(input.depth, 1, 10)},

  // Biggest note it is allowed to add, roughly. Rules at the top win.
  MAX_TOKENS: ${clamp(input.maxTokens, 20, 4000)}
};

const MARKER = ${JSON.stringify(`[FORGED: ${name.toUpperCase()}]`)};

const RULES = ${JSON.stringify(rules, null, 2)};

${NEWEST_FIRST}
function messageText(message) {
  if (!message) return "";
  if (typeof message === "string") return message;
  return String(message.message ?? message.content ?? message.text ?? "");
}

// Whole words. A star at the end matches any ending.
function mentions(text, word) {
  const open = word.endsWith("*");
  const safe = word.replace(/\\*+$/, "").replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&");
  return new RegExp("(?<![\\\\p{L}\\\\p{N}])" + safe + (open ? "" : "(?:'s|s|es)?(?![\\\\p{L}\\\\p{N}])"), "iu").test(text);
}

const turns = newestFirst().map(messageText).slice(0, CONFIG.HISTORY_DEPTH);
const count = Number(context.chat.message_count) || turns.length;

const awake = RULES.filter((rule) => {
  const text = rule.scope === "last" ? turns[0] || "" : turns.join("\\n");
  if (count < rule.from || count % rule.every !== 0) return false;
  if (rule.unless.some((word) => mentions(text, word))) return false;
  return !rule.words.length || rule.words.some((word) => mentions(text, word));
});

const note = [];
for (const rule of awake) {
  if (Math.ceil([MARKER, ...note, rule.note].join("\\n").length / 4) <= CONFIG.MAX_TOKENS) note.push(rule.note);
}

// Only ever added to the end. Nothing on the card gets replaced.
if (note.length && !String(context.character.scenario).includes(MARKER)) {
  context.character.scenario += "\\n\\n" + MARKER + "\\n" + note.join("\\n");
}
`
}
