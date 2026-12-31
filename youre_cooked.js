"use worker";

/*
 * You're Cooked v0.1
 * Situational dread and helplessness helper for fictional scenes where the
 * established character, power gap, and immediate danger genuinely support it.
 * It does not turn ordinary scenes into horror and does not force violence.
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

const HISTORY_DEPTH = 8;
const MAX_TOKENS = 210;
const MIN_ACTIVATION_SCORE = 7;
const DEBUG = false;

const SIGNALS = {
  danger: /\b(?:danger|dangerous|threat|threaten|threatened|kill|killed|death|die|deadly|violent|violence|murder|assassin\w*|execution|hostile|sadistic)\b/i,
  helpless: /\b(?:helpless|powerless|trapped|cornered|captured|kidnapped|restrained|bound|tied|cannot move|can't move|cannot escape|can't escape|no escape|nowhere to run|at .* mercy|outmatched|overpowered)\b/i,
  power: /\b(?:overwhelming|unstoppable|invincible|immortal|demon|monster|superhuman|powerful|stronger|far stronger|outclassed|godlike|queen|king)\b/i,
  failed: /\b(?:failed|failure|caught|discovered|woke|wakes|awakens|ambush failed|assassination failed|escape failed)\b/i,
  fear: /\b(?:afraid|fear|terrified|terror|dread|panic|scared|trembling|shaking)\b/i,
  safe: /(?<!\b(?:no|not|never|isn't) (?:a )?)\b(?:safe|friendly|kind|gentle|peaceful|playful|joking|relaxed|comfort|reassur|no danger|out of danger)\b/i,
};

function textOf(m) {
  if (!m) return "";
  if (typeof m === "string") return m;
  return String(m.message ?? m.content ?? m.text ?? "");
}

const messages = newestFirst().slice(0, HISTORY_DEPTH);
const recent = messages.map(textOf).filter(Boolean);
const latest = textOf(context.chat.last_message) || recent[0] || "";
const history = recent.join("\n");
const characterText = [
  context.character.name,
  context.character.personality,
  context.character.description,
  context.character.scenario,
].filter(Boolean).join("\n");

let score = 0;
if (SIGNALS.danger.test(latest)) score += 3;
else if (SIGNALS.danger.test(history)) score += 2;
if (SIGNALS.helpless.test(latest)) score += 4;
else if (SIGNALS.helpless.test(history)) score += 2;
if (SIGNALS.power.test(history) || SIGNALS.power.test(characterText)) score += 2;
if (SIGNALS.failed.test(latest)) score += 2;
if (SIGNALS.fear.test(history)) score += 1;
if (SIGNALS.danger.test(characterText)) score += 2;
if (SIGNALS.safe.test(latest)) score -= 5;

if (score >= MIN_ACTIVATION_SCORE && SIGNALS.danger.test(history + "\n" + characterText) && SIGNALS.helpless.test(history)) {
  // Most important first. Lines that do not fit are left out.
  const lines = [
    "[YOU'RE COOKED — SITUATIONAL DREAD]",
    "The danger here is real and control is gone. Make it felt instead of stating it.",
    "- Stay inside the fear. Attention locks on the threat, time stretches, the body gives it away. Use one or two details, not a list.",
    "- Presence is enough. A look, a step or a silence carries weight. No villain act needed.",
    "- Keep the power gap. Do not invent an opening or a lucky way out.",
    "- Let pauses and impossible choices set the pace. Not every beat gets louder.",
    "- The dangerous one stays in character, calm or bored if that is who they are.",
    "- No plot armor to keep the chat going, and no forced death either.",
  ];
  let output = "";
  for (const line of lines) {
    const next = output ? output + "\n" + line : line;
    if (Math.ceil(next.length / 4) <= MAX_TOKENS) output = next;
  }
  context.character.scenario += "\n\n" + output;
  if (DEBUG) console.log("[YOU'RE COOKED]", { score });
}
