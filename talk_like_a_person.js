"use worker";

/*
 * Talk Like A Person (JanitorAI script)
 * v0.1.0
 *
 * Makes dialogue sound spoken. Wakes up when a conversation is actually
 * going on, or when the bot has started giving speeches.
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

  // A single quoted line this long counts as a monologue.
  SPEECH_WORDS: 45
};

const MARKER = "[REAL SPEECH]";
const LEAD = "Dialogue should sound spoken, not written.";
const CLOSE = "Keep each voice different and true to the card. Do not add stutters or slang to someone who would not use them.";

/** One quoted line that runs longer than a person would talk. */
function speech(all) {
  return all.some(turn =>
    (turn.match(/["\u201c][^"\u201c\u201d]+["\u201d]/g) || [])
      .some(line => line.split(/\s+/).length >= CONFIG.SPEECH_WORDS));
}

/** People are talking back and forth, not just one stray quote. */
function backAndForth(all) {
  return (all.slice(0, 3).join(" ").match(/["\u201c][^"\u201c\u201d]{2,}["\u201d]/g) || []).length >= 3;
}

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "speech",
    weight: 4,
    when: speech,
    line: "Somebody just gave a speech. Keep this reply to a line or two at a time, with room for others to cut in."
  },
  {
    id: "talk",
    weight: 3,
    when: backAndForth,
    line: "Let people interrupt, trail off, repeat a word, answer the wrong question or not answer."
  },
  {
    id: "explain",
    weight: 3,
    rx: /\b(?:explain(?:s|ed)?|tell me (?:everything|what happened|why|about)|what happened|start talking|confess(?:es|ed)?|the truth is|let me tell you)\b/gi,
    line: "Give information in pieces. They leave something out, get a detail wrong or stop before the important part."
  },
  {
    id: "heated",
    weight: 3,
    rx: /\b(?:yell(?:s|ed|ing)?|shout(?:s|ed|ing)?|scream(?:s|ed|ing)? at|argu(?:e|es|ed|ing)|snap(?:s|ped) (?:at|back)|curs(?:es|ed) at)\b/gi,
    line: "Angry people are not eloquent. Short words, half sentences, the same point twice."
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
