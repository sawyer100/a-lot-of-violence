"use worker";

/*
 * Raw Cut (JanitorAI script)
 * v0.1.0
 *
 * Prose cleanup. Counts habits in the recent chat and only complains about
 * the ones that keep happening. One dash is fine. Nine is not.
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
  HISTORY_DEPTH: 6,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 165,

  // How much has to match before it says anything.
  MIN_SCORE: 3
};

const MARKER = "[RAW CUT]";
const LEAD = "The recent writing is overdone. Write this reply plain and close to the action.";
const CLOSE = "Short paragraphs. Keep the tense, point of view and voice already in use. Do not mention these notes.";

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "dash",
    weight: 3,
    min: 5,
    rx: /\u2014|\s--\s/gi,
    line: "Stop using em dashes. End the sentence or use a comma."
  },
  {
    id: "simile",
    weight: 3,
    min: 4,
    rx: /\b(?:like an? \w+|as if|as though|as \w+ as an?)\b/gi,
    line: "Drop the comparisons. If a thing is ordinary, name it and move on."
  },
  {
    id: "named",
    weight: 3,
    min: 3,
    rx: /\b(?:(?:a|the) (?:wave|surge|flicker|pang|rush|mix|mixture|sense) of \w+|(?:felt|feels|feeling) (?:a|an|the) \w+|(?:his|her|their) heart (?:rac|pound|hammer|skip)\w+)\b/gi,
    line: "Do not name the emotion. Show what the person does with their hands, their mouth or the nearest object."
  },
  {
    id: "purple",
    weight: 3,
    min: 3,
    rx: /\b(?:ozone|testament to|dance of|symphony|tapestry|palpable|deafening silence|unspoken|electric(?:ity)?|velvet(?:y)?|orbs|a breath (?:he|she|they) didn't know|time (?:seemed to )?(?:stop|stood|slow)\w*|predatory|dangerous(?:ly)? low)\b/gi,
    line: "Stock phrases keep coming back. Use a detail only this room and these people have."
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
