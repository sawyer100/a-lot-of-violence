"use worker";

/* Malice Aforethought v0.2 — motive and intentionality continuity. */
context.character = context.character || {};
context.chat = context.chat || {};
context.character.scenario = context.character.scenario || "";
context.character.personality = context.character.personality || "";

// The scenario without what other scripts already added to it, so the order
// they run in does not change what this one thinks the card says.
function ownScenario() {
  const text = String(context.character.scenario || "");
  const at = text.search(/\[(?:ACTION VARIETY|VIOLENCE|BLOODLOSS|SUPPLIES|DYNAMIC ESCALATION|GODCOMPLEX|PHYSICS|GRUDGE LEDGER|HANDS OFF|HISTORICAL EQUIPMENT|HOLD THE TENSION|MALICE AFORETHOUGHT|NO CLEAN FIGHTS|PHYSICAL MOMENTUM|RAW CUT|NOT THE SAME GUY|DIALOGUE|SCENE AFTERMATH|WITNESSES|ANTI-CLICHE|REAL SPEECH|THE QUIET PART|WORLD MOVES|WHO KNOWS WHAT|YOU'RE COOKED|FORGED)/);
  return at < 0 ? text : text.slice(0, at);
}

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

const HISTORY_DEPTH = 8;
const MAX_TOKENS = 130;
const MIN_SCORE = 5;
const DEBUG = false;
const SHARED_BUDGET = 360;
const BUDGET_RE = /\n?\[DIALOGUE MODULE BUDGET: (\d+)\/360\]/;

function words(text) {
  return new Set((text.toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) || []));
}
function countWords(text, terms) {
  const set = words(text);
  return terms.reduce((n, term) => n + (set.has(term) ? 1 : 0), 0);
}
function countPhrases(text, phrases) {
  const lower = text.toLowerCase();
  return phrases.reduce((n, phrase) => n + (lower.includes(phrase) ? 1 : 0), 0);
}
function appendGuidance(out) {
  const tokens = Math.ceil(out.length / 4);
  if (tokens > MAX_TOKENS) return false;
  const match = context.character.scenario.match(BUDGET_RE);
  const used = match ? Number(match[1]) : 0;
  if (used + tokens > SHARED_BUDGET) return false;
  context.character.scenario = context.character.scenario.replace(BUDGET_RE, "");
  context.character.scenario += "\n\n" + out + "\n[DIALOGUE MODULE BUDGET: " + (used + tokens) + "/" + SHARED_BUDGET + "]";
  return true;
}

function msg(m) {
  if (!m) return "";
  if (typeof m === "string") return m.toLowerCase();
  return String(m.message ?? m.content ?? m.text ?? "").toLowerCase();
}
const card = [context.character.personality, context.character.description || "", ownScenario(), context.character.first_message || ""].join(" ").toLowerCase();
const messages = newestFirst().slice(0, HISTORY_DEPTH);
const latest = msg(context.chat.last_message) || msg(messages[0]);
const recent = messages.map(msg).filter(Boolean).join(" ");

const intentional = ["calculating","scheming","manipulative","strategic","methodical","controlling","possessive","jealous","vindictive","sadistic","cruel","malicious","deceptive","ruthless"];
const motives = ["revenge","jealous","betray","punish","humiliate","control","provoke","resent","secret","plan","trap"];
const motivePhrases = ["teach a lesson","make him jealous","make her jealous","make them jealous","get revenge","planned to","intended to"];
const reluctant = ["gentle","kindhearted","pacifist","nonviolent","merciful","accidental","careless"];

const scene = countWords(latest, motives) * 2 + countWords(recent, motives) + countPhrases(recent, motivePhrases) * 2;
let score = countWords(card, intentional) * 3 + scene;
score -= countWords(card, reluctant) * 2;

// A scheming card is not enough. A motive has to be in play.
if (scene > 1 && score >= MIN_SCORE) {
  const out = [
    "[MALICE AFORETHOUGHT — INTENT CONTINUITY]",
    "When this character makes a cruel, deceptive or manipulative choice, let existing motives drive it.",
    "- Motive → intention → opportunity → action → consequence. Do not invent a motive after a random act.",
    "- Ground it in established desires, resentments, stakes or plans, and keep it afterward.",
    "- They may hide, lie about or refuse to explain it.",
    "- Never manufacture cruelty or a plan because of this note."
  ].join("\n");
  appendGuidance(out);
  if (DEBUG) console.log("[MALICE AFORETHOUGHT]", { score });
}
