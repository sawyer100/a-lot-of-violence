"use worker";

/*
 * Checkup (JanitorAI script)
 * v0.1.0
 *
 * Changes nothing. Paste it as an Advanced script, send a message in Test
 * Chat and read the debug panel. It says how JanitorAI hands over the chat.
 */

(function () {
  const chat = (typeof context === "object" && context && context.chat) || {};
  const list = Array.isArray(chat.last_messages) ? chat.last_messages : [];
  const read = (m) => String((m && typeof m === "object" ? m.message ?? m.content ?? m.text : m) ?? "");
  const latest = read(chat.last_message);
  const first = read(list[0]);
  const last = read(list[list.length - 1]);

  let order = "cannot tell, send a different message";
  if (list.length < 2) order = "cannot tell, send more messages";
  else if (last === latest && first !== latest) order = "oldest first";
  else if (first === latest && last !== latest) order = "newest first";

  const count = Number(chat.message_count);
  const bots = list.filter((m) => m && m.is_bot === true).length;

  console.log("[CHECKUP] scripts run: yes");
  console.log("[CHECKUP] messages handed over: " + list.length + " of " + (Number.isFinite(count) ? count : "unknown"));
  console.log("[CHECKUP] order: " + order);
  console.log("[CHECKUP] bot messages in there: " + bots);
  console.log("[CHECKUP] dates: " + (list[0] && list[0].date ? "yes" : "no"));
  console.log("[CHECKUP] message fields: " + (list[0] && typeof list[0] === "object" ? Object.keys(list[0]).join(", ") : typeof list[0]));
})();
