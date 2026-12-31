"use worker";

/* Say Something Horrible v0.2 — contextual fictional dialogue intensity. */
context.character = context.character || {};
context.chat = context.chat || {};
context.character.scenario = context.character.scenario || "";
context.character.personality = context.character.personality || "";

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

const HISTORY_DEPTH = 6;
const MAX_TOKENS = 125;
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
const card = [context.character.personality, context.character.description || "", context.character.scenario].join(" ").toLowerCase();
const messages = newestFirst().slice(0, HISTORY_DEPTH);
const latest = msg(context.chat.last_message) || msg(messages[0]);
const recent = messages.map(msg).filter(Boolean).join(" ");

const cruel = ["sadistic","cruel","vicious","brutal","ruthless","callous","malicious","vindictive","merciless","violent"];
const vulgar = ["vulgar","foul-mouthed","profane","crude","obscene","mouthy"];
const hostile = ["threat","threats","threaten","threatens","threatened","hate","hates","furious","rage","enemy","revenge","punish","punishes","hurt","hurts","fight","fights","torture","tortures","kill","kills","killed","intimidate","intimidates","humiliate","humiliates"];
const hostilePhrases = ["make you suffer","teach you a lesson","you'll regret","you will regret"];
const gentle = ["gentle","kindhearted","kind-hearted","pacifist","nonviolent","soft-spoken","merciful"];

let score = countWords(card, cruel) * 3 + countWords(card, vulgar) * 2;
const scene = countWords(latest, hostile) * 2 + countWords(recent, hostile) + countPhrases(recent, hostilePhrases) * 2;
score += scene;
score -= countWords(card, gentle) * 4;

// A cruel card is not enough. Something hostile has to be going on.
if (scene > 0 && score >= MIN_SCORE) {
  const out = [
    "[DIALOGUE INTENSITY]",
    "The character and scene support harsher speech. Keep their actual personality and motive.",
    "- Dialogue may be vicious, profane, cruel, morbid or disturbingly matter-of-fact instead of stock threats.",
    "- Horrific imagery is allowed; keep it narrative, not instructional.",
    "- Do not max it out every reply. Understatement or silence may hit harder.",
    "- Never make a gentle character cruel because of this note."
  ].join("\n");
  appendGuidance(out);
  if (DEBUG) console.log("[SAY SOMETHING HORRIBLE]", { score });
}
