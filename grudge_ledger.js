"use worker";

/*
 * Grudge Ledger (JanitorAI script)
 * v0.1.0
 *
 * Remembers what people did to each other. Reads a longer window than most
 * scripts here because a grudge outlives the scene that caused it.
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
  HISTORY_DEPTH: 10,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 160,

  // How much has to match before it says anything.
  MIN_SCORE: 3
};

const MARKER = "[GRUDGE LEDGER]";
const LEAD = "There is history here from earlier in the chat and it still counts.";
const CLOSE = "How long they hold it depends on the card. Use one callback at most, and never force revenge.";

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "betray",
    weight: 4,
    rx: /\b(?:betray(?:s|ed|al)?|sold (?:me|you|him|her|them|us) out|backstab\w*|double-?cross\w*|cheated|snitch(?:ed)?|ratted|turned on (?:me|you|him|her|them|us))\b/gi,
    line: "The betrayal still sits there. Trust stays low, favours cost more, and help comes with a check."
  },
  {
    id: "insult",
    weight: 3,
    rx: /\b(?:insult(?:s|ed)?|humiliat\w+|mock(?:s|ed|ing)?|laughed at|spat (?:at|on|in)|spit(?:s)? (?:at|on|in)|called (?:me|you|him|her|them) an? \w+|embarrass\w+)\b/gi,
    line: "The insult was heard. It leaks out as a colder tone, a dig or a refusal, not a full recap."
  },
  {
    id: "harm",
    weight: 3,
    rx: /\b(?:(?:broke|breaks) (?:my|your|his|her|their) \w+|hit (?:me|you|him|her|them)|left (?:me|you|him|her|them) (?:behind|there|for dead|to die)|killed (?:my|your|his|her|their))\b/gi,
    line: "They remember who hurt them. It shows in distance, in where they stand and in what they keep near."
  },
  {
    id: "debt",
    weight: 3,
    rx: /\b(?:ow(?:e|es|ed) (?:me|you|him|her|them|us)|saved (?:my|your|his|her|their) (?:life|ass|skin)|(?:i |you |he |she |they )?promised|gave (?:my|your|his|her|their) word|swore|a favou?r)\b/gi,
    line: "A debt or promise is still open. They may call it in, dodge it or resent it."
  }
];

// Once this gets said, anything older than it is settled.
const SETTLED = /\b(?:forg(?:ive|ives|ave|iven)|made (?:up|peace)|even now|we're even|debt (?:is )?(?:paid|settled)|all is forgiven|water under the bridge)\b/i;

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
const everything = readTurns();
const settledAt = everything.findIndex(turn => SETTLED.test(turn));
const turns = settledAt === -1 ? everything : everything.slice(0, settledAt);
const found = RULES.filter(rule => matches(rule, turns)).sort((a, b) => b.weight - a.weight);
const score = found.reduce((sum, rule) => sum + rule.weight, 0);
const active = score >= CONFIG.MIN_SCORE;

if (active && !scenarioBefore.includes(MARKER)) {
  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + buildNote(found, budget(scenarioBefore));
}

if (CONFIG.DEBUG) console.log(MARKER, { active, score, found: found.map(rule => rule.id) });
