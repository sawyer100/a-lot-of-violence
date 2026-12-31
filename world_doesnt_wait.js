"use worker";

/*
 * World Doesn't Wait (JanitorAI script)
 * v0.1.0
 *
 * Unsticks a stalled scene. Looks for tiny replies, silence and waiting around,
 * then tells the characters to act on what they already want.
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
  HISTORY_DEPTH: 5,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 160,

  // How much has to match before it says anything.
  MIN_SCORE: 3,

  // A newest message with this many words or fewer counts as a stalled turn.
  SHORT_REPLY_WORDS: 8
};

const MARKER = "[WORLD MOVES]";
const LEAD = "The scene is stalling. Move it with what is already in the story.";
const CLOSE = "One new thing per reply. No random disaster, and nothing that makes choices for {{user}}.";

/** The newest message is so short that the bot has nothing to work with. */
function tinyReply(all) {
  const count = (all[0].match(/[a-z0-9']+/gi) || []).length;
  return count > 0 && count <= CONFIG.SHORT_REPLY_WORDS;
}

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "tiny",
    weight: 3,
    when: tinyReply,
    line: "Somebody in the scene acts first, going after something they already wanted. Do not stand there and wait for {{user}}."
  },
  {
    id: "silence",
    weight: 3,
    rx: /\b(?:say(?:s)? nothing|said nothing|stay(?:s|ed)? (?:quiet|silent)|silen(?:t|ce)|(?:does not|doesn't|don't|do not|didn't) (?:answer|respond|reply|move)|ignor(?:e|es|ed|ing))\b/gi,
    line: "Silence is an answer and they take it as one: they push, misread it, lose patience or leave."
  },
  {
    id: "waiting",
    weight: 2,
    rx: /\b(?:wait(?:s|ed|ing)?|nothing happens|sits? (?:there|around)|stares? at the|bored|hours pass|time passes)\b/gi,
    line: "Let something off to the side arrive: a consequence, a rumour, a person who was already on the way."
  },
  {
    id: "blocked",
    weight: 2,
    rx: /\b(?:refus(?:e|es|ed|ing)|won't|will not|no way|not happening|forget it|denied|locked out)\b/gi,
    line: "When one way is blocked they try another. Change the tactic, not the goal."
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
