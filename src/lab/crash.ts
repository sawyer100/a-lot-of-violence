import type { ChatMessage } from './chat.ts'
import type { LabScript } from './types.ts'

export interface Hit {
  slug: string
  tokens: number
  /** What the script added to the card on this turn. */
  note: string
}

export interface Turn {
  /** 1 for the first message you sent. */
  number: number
  message: string
  hits: Hit[]
  tokens: number
}

export interface CrashReport {
  turns: Turn[]
  /** Scripts that never said anything in this chat. */
  silent: string[]
  /** Scripts that threw, with the error. */
  broken: Array<{ slug: string; error: string }>
  peak: number
}

const tokensIn = (text: string) => Math.ceil(text.length / 4)
/** The dialogue scripts share one budget line and rewrite it. It is bookkeeping, not a note. */
const withoutBudget = (scenario: unknown) => String(scenario).replace(/\n?\[DIALOGUE MODULE BUDGET: \d+\/360\]/g, '')
const quiet = { log() {}, warn() {}, error() {}, info() {}, debug() {} }

/**
 * Runs the stack once for every message you sent, the way a real chat would.
 * Only ever give this scripts from this repository. It runs them.
 */
export function crashTest(messages: ChatMessage[], scripts: LabScript[], card = ''): CrashReport {
  const broken = new Map<string, string>()
  const compiled = scripts.flatMap((script) => {
    try {
      const run = new Function('context', 'console', script.code) as (context: unknown, console: unknown) => void
      return [{ slug: script.slug, run }]
    } catch (error) {
      // Bad code, or a browser that does not allow this. Say so instead of taking the page down.
      broken.set(script.slug, error instanceof Error ? error.message : String(error))
      return []
    }
  })
  const fired = new Set<string>()
  const turns: Turn[] = []

  messages.forEach((message, index) => {
    if (message.isBot) return

    // Oldest first. The scripts sort it out either way.
    const recent = messages
      .slice(0, index + 1)
      .map((item) => ({ message: item.text, is_bot: item.isBot }))
    const context = {
      character: { name: 'Bot', personality: card, scenario: '', example_dialogs: '' },
      chat: { last_message: message.text, last_messages: recent, message_count: index + 1 },
    }

    const hits: Hit[] = []
    for (const script of compiled) {
      const before = withoutBudget(context.character.scenario)
      try {
        script.run(context, quiet)
      } catch (error) {
        broken.set(script.slug, error instanceof Error ? error.message : String(error))
      }
      const after = withoutBudget(context.character.scenario)
      if (after === before) continue
      const note = (after.startsWith(before) ? after.slice(before.length) : after).trim()
      if (!note) continue
      fired.add(script.slug)
      hits.push({ slug: script.slug, tokens: tokensIn(note), note })
    }

    turns.push({
      number: turns.length + 1,
      message: message.text,
      hits,
      tokens: hits.reduce((sum, hit) => sum + hit.tokens, 0),
    })
  })

  return {
    turns,
    silent: scripts.map((script) => script.slug).filter((slug) => !fired.has(slug) && !broken.has(slug)),
    broken: [...broken].map(([slug, error]) => ({ slug, error })),
    peak: Math.max(0, ...turns.map((turn) => turn.tokens)),
  }
}
