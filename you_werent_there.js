"use worker";

/*
 * You Weren't There (JanitorAI script)
 * v0.1.0
 *
 * Keeps knowledge where it belongs. A character knows what they saw, heard
 * or were told, and nothing else. Stays quiet when nobody is hiding anything.
 *
 * Idea from Akkun's prompts: https://asd-58.gitbook.io/akkun-prompts
 */

context.character = context.character || {};
context.chat = context.chat || {};
context.character.scenario = context.character.scenario || "";

// The chat, newest message first. JanitorAI does not say which end is newest,
// so this checks the dates, then last_message, then assumes oldest first.
function newestFirst() {
  const chat = context.chat || {};
  const read = (m) => String((m && typeof m === "object" ? m.message ?? m.content ?? m.text : m) ?? "");
  const time = (m) => (typeof m?.date === "number" ? m.date : Date.parse(m?.date));
  const list = (Array.isArray(chat.last_messages) ? chat.last_messages : []).filter((m) => read(m).trim());
  const latest = read(chat.last_message);
  const first = list[0];
  const last = list[list.length - 1];
  let oldestFirst = true;
  if (Number.isFinite(time(first)) && Number.isFinite(time(last)) && time(first) !== time(last)) {
    oldestFirst = time(first) < time(last);
  } else if (latest && read(first) === latest && read(last) !== latest) {
    oldestFirst = false;
  }
  if (oldestFirst) list.reverse();
  if (latest.trim() && read(list[0]) !== latest) list.unshift({ message: latest });
  return list;
}

const CONFIG = {
  // Logs what matched while you test.
  DEBUG: false,

  // How many recent messages it reads.
  HISTORY_DEPTH: 8,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 165,

  // How much has to match before it says anything.
  MIN_SCORE: 3
};

const MARKER = "[WHO KNOWS WHAT]";
const LEAD = "Characters only know what they saw, heard or were told in the story.";
const CLOSE = "They may guess, assume or be flat out wrong. Never let them react to narration they could not perceive.";

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "secret",
    weight: 3,
    rx: /\b(?:secret(?:s|ly)?|hid(?:es|ing|den)? (?:it|the|my|his|her|their)|hiding something|conceal\w*|don't tell|do not tell|never told|nobody knows|no one knows|cover(?:s|ed)? (?:it )?up)\b/gi,
    line: "A secret stays secret until it is said, found or worked out from something on the page."
  },
  {
    id: "lie",
    weight: 3,
    rx: /\b(?:lie[sd]? (?:to|about)|lying (?:to|about)|i lie\b|bluff\w*|disguis\w+|fake name|pretend(?:s|ed|ing)?|undercover|alibi)\b/gi,
    line: "Lies and disguises work until something gives them away. Suspicion needs a reason they could point at."
  },
  {
    id: "thought",
    weight: 3,
    rx: /\b(?:(?:i|he|she|they) (?:think|thinks|thought|wonder|wonders|wondered) to (?:myself|himself|herself|themselves)|in my head|silently|under (?:my|his|her|their) breath|keep(?:s)? (?:it|that) to (?:myself|himself|herself|themselves))\b/gi,
    line: "Private thoughts are not audible. They can react to a face, a pause or a tone, not to the thought."
  },
  {
    id: "away",
    weight: 2,
    rx: /\b(?:while (?:he|she|they|you) (?:was|were|is|are) (?:gone|away|out|asleep)|behind (?:his|her|their|your) back|(?:sneaks?|snuck|slips?|slipped) (?:out|away|past)|when (?:he|she|they) (?:left|leaves)|whisper(?:s|ed|ing)?|out of earshot)\b/gi,
    line: "If they were not in the room, they missed it. They need a witness, a trace or a rumour to find out."
  }
];

function messageText(message) {
  if (!message) return "";
  if (typeof message === "string") return message;
  return String(message.message ?? message.content ?? message.text ?? "");
}

function tokens(text) {
  return Math.ceil(text.length / 4);
}

function readTurns() {
  return newestFirst().map(messageText).slice(0, CONFIG.HISTORY_DEPTH);
}

function matches(rule, turns) {
  if (rule.when) return turns.length > 0 && rule.when(turns);
  const hits = turns.reduce((sum, turn) => sum + (turn.match(rule.rx) || []).length, 0);
  return hits >= (rule.min || 1);
}

function budget(scenario) {
  const shared = scenario.match(/\[CONTEXT BUDGET:[^\]]*per_script=(\d+)/i);
  const limit = CONFIG.MAX_TOKENS;
  return shared ? Math.min(limit, Math.max(80, Number(shared[1]))) : limit;
}

function buildNote(found, limit) {
  const lines = [MARKER, LEAD, CLOSE];
  for (const rule of found) {
    const next = [...lines.slice(0, -1), "- " + rule.line, CLOSE];
    if (tokens(next.join("\n")) <= limit) lines.splice(lines.length - 1, 0, "- " + rule.line);
  }
  return lines.join("\n");
}

const scenarioBefore = String(context.character.scenario);
const turns = readTurns();
const found = RULES.filter(rule => matches(rule, turns)).sort((a, b) => b.weight - a.weight);
const score = found.reduce((sum, rule) => sum + rule.weight, 0);
const active = score >= CONFIG.MIN_SCORE;

if (active && !scenarioBefore.includes(MARKER)) {
  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + buildNote(found, budget(scenarioBefore));
}

if (CONFIG.DEBUG) console.log(MARKER, { active, score, found: found.map(rule => rule.id) });
