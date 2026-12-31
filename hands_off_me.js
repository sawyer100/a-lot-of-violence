"use worker";

/*
 * Hands Off Me (JanitorAI script)
 * v0.1.0
 *
 * Keeps {{user}} in the hands of the person playing them.
 * Unlike the other scripts this one is always on, because the bot can
 * hijack you in any scene. A calm chat only gets the short version.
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
  HISTORY_DEPTH: 4,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 170
};

const MARKER = "[HANDS OFF]";
const LEAD = "{{user}} belongs to the player. Never write {{user}}'s speech, thoughts, feelings, choices or movements.";
const CLOSE = "Do not repeat what {{user}} just did back to them. End on something they can react to.";

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "touch",
    weight: 3,
    rx: /\b(?:grab(?:s|bed|bing)?|shov(?:e|es|ed|ing)|punch(?:es|ed|ing)?|swing(?:s|ing)?|swung|slap(?:s|ped)?|kick(?:s|ed|ing)?|tackl(?:e|es|ed|ing)|pin(?:s|ned|ning)|chok(?:e|es|ed|ing)|drag(?:s|ged|ging)?|stab(?:s|bed|bing)?|lung(?:e|es|ed|ing)|pull(?:s|ed) (?:you|me|him|her|them))\b/gi,
    line: "Anything done to {{user}}'s body is an attempt. Write the swing, the grip, the weight behind it, then stop before it lands or fails."
  },
  {
    id: "partial",
    weight: 2,
    rx: /\b(?:tr(?:y|ies|ied) to|attempts? to|starts? to|began to|begins? to|hesitat\w+|almost|about to|reach(?:es|ed|ing)? for)\b/gi,
    line: "If {{user}} only started or tried something, do not finish it for them or decide how it went."
  },
  {
    id: "asked",
    weight: 1,
    rx: /\?/gi,
    line: "If {{user}} is asked something, leave the question open. Do not answer it for them."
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
const active = turns.length > 0;

if (active && !scenarioBefore.includes(MARKER)) {
  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + buildNote(found, budget(scenarioBefore));
}

if (CONFIG.DEBUG) console.log(MARKER, { active, score, found: found.map(rule => rule.id) });
