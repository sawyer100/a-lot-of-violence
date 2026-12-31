import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { forge, toWords } from "../src/lab/forge.ts";
import { butcher, trimmedCard, loreScript, cardName } from "../src/lab/butcher.ts";
import { NEWEST_FIRST } from "../src/lab/newestFirst.ts";
import { bigCard } from "../src/data/labExamples.ts";

const run = (code, chat, count = chat.length, newestFirst = false) => {
  const list = chat.map((message) => ({ message }));
  if (newestFirst) list.reverse();
  const context = { character: { scenario: "Before." }, chat: { last_messages: list, last_message: chat.at(-1), message_count: count } };
  vm.runInNewContext(code, { context, console });
  assert.ok(context.character.scenario.startsWith("Before."));
  return context.character.scenario.slice(7);
};
const rule = (extra) => ({ name: "r", words: [], unless: [], scope: "recent", from: 0, every: 1, note: "NOTE", ...extra });
const script = (rules, extra) => forge({ name: "Test", depth: 4, maxTokens: 200, rules, ...extra });

test("forge: scripts and the forge read the chat the same way", () => {
  assert.ok(fs.readFileSync("bloodloss.js", "utf8").includes(NEWEST_FIRST));
});

test("forge: words are whole words, stars match endings", () => {
  const code = script([rule({ words: ["hit", "welcom*"] })]);
  assert.equal(run(code, ["a white cat"]), "");
  assert.match(run(code, ["he hits me"]), /NOTE/);
  assert.match(run(code, ["very welcoming"]), /NOTE/);
  assert.match(run(script([rule({ words: ["дождь", "c++"] })]), ["идёт дождь"]), /NOTE/);
});

test("forge: scope, depth and sort order", () => {
  const chat = ["rain", "one", "two", "three", "four"];
  assert.equal(run(script([rule({ words: ["rain"] })]), chat), "");
  assert.equal(run(script([rule({ words: ["rain"], scope: "last" })]), ["rain", "one"]), "");
  for (const flip of [true, false]) assert.match(run(script([rule({ words: ["rain"] })]), ["rain", "one", "two"], 3, flip), /NOTE/);
});

test("forge: unless, from and every", () => {
  assert.equal(run(script([rule({ words: ["rain"], unless: ["inside"] })]), ["rain inside"]), "");
  assert.equal(run(script([rule({ from: 20 })]), ["x"], 19), "");
  assert.match(run(script([rule({ from: 20 })]), ["x"], 20), /NOTE/);
  assert.equal(run(script([rule({ every: 5 })]), ["x"], 9), "");
  assert.match(run(script([rule({ every: 5 })]), ["x"], 10), /NOTE/);
});

test("forge: stays in its limit and drops the last rules first", () => {
  const out = run(script([rule({ note: "first" }), rule({ note: "y".repeat(2000) }), rule({ note: "third" })], { maxTokens: 60 }), ["x"]);
  assert.match(out, /first\nthird$/);
});

test("forge: nothing typed in can break out into code", () => {
  const evil = '*/ throw 1; /* `${boom}` "];\n\\';
  const code = script([rule({ name: evil, words: ["a(b"], note: evil })], { name: evil });
  assert.equal(run(code, ["nothing"]), "");
  assert.ok(run(code, ["see a(b ok"]).includes(evil.trim()));
  assert.equal(script([]), "");
  assert.deepEqual(toWords("Rain, rain, , storm*\n*"), ["rain", "storm*"]);
});

test("butcher: keeps who they are, moves the world", () => {
  const cuts = butcher(bigCard);
  const find = (word) => cuts.find((cut) => cut.text.includes(word));
  assert.equal(cardName(bigCard), "Marco Vale");
  for (const word of ["Personality:", "Speech:", "{{user}}"]) assert.equal(find(word).verdict, "stay", word);
  for (const word of ["Dante", "The Anchor", "Harbor Crew"]) assert.equal(find(word).verdict, "move", word);
  assert.ok(cuts.every((cut) => !cut.keys.includes("marco vale") && !cut.keys.includes("marco")));
  assert.ok(cuts.some((cut) => cut.twice));
});

test("butcher: loses nothing", () => {
  for (const card of [bigCard, "Just one line.", "# A\n## B\ntext\n\nmore", "<x>\nName: Bo\n</x>\n- a\n- b", ""]) {
    const words = (text) => text.replace(/<\/[^>]+>/g, "").split(/\s+/).filter(Boolean).sort();
    assert.deepEqual(words(butcher(card).map((cut) => cut.text).join("\n")), words(card));
  }
});

test("butcher: the lore comes back when it is mentioned, and only then", () => {
  const cuts = butcher(bigCard);
  const code = loreScript(cuts, "Marco Vale");
  assert.ok(!trimmedCard(cuts).includes("Dante"));
  assert.equal(run(code, ["Nice weather today."]), "");
  const out = run(code, ["Have you talked to Dante?"]);
  assert.match(out, /Dante/);
  assert.doesNotMatch(out, /Harbor Crew runs/);
  for (const cut of cuts.filter((c) => c.verdict === "move")) assert.ok(run(code, [`Tell me about ${cut.keys[0]}.`]).includes(cut.text), cut.title);
});

test("butcher: a part with no key cannot be moved", () => {
  const [cut] = butcher("History: it was bad and sad.");
  assert.equal(cut.verdict, "stay");
  assert.equal(trimmedCard([{ ...cut, verdict: "move", keys: [] }]), cut.text);
});
