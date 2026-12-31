import { forge } from './forge.ts'

export interface Cut {
  id: number
  title: string
  /** The text as it was written, label included. */
  text: string
  tokens: number
  verdict: 'stay' | 'move'
  /** Why, in a few words. */
  why: string
  /** Words that bring it back once it has moved. */
  keys: string[]
  /** Another part of the card already says this. */
  twice: boolean
}

export const tokensIn = (text: string) => Math.ceil(text.trim().length / 4)

/* Who they are. It has to be there on every message. */
const STAY = /\b(?:name|age|gender|sex|species|race|appearance|looks|height|body|hair|eyes|cloth\w*|outfit|personality|traits?|speech|voice|talks?|dialogue|accent|mannerisms?|habits?|likes|dislikes|kinks?|sexual\w*|behaviou?rs?|goals?|motivations?|fears?|flaws?|rules?|system|instructions?|notes?|scenario|occupation|job|user|overview|summary)\b/i

/* The world around them. It only matters when it comes up. */
const MOVE = /\b(?:world\w*|setting|lore|locations?|places?|city|town|kingdom|country|house|factions?|organi[sz]ations?|gang|guild|crew|company|famil(?:y|ies)|friends?|siblings?|parents?|npcs?|side characters?|supporting|other characters|enem(?:y|ies)|rivals?|allies|ex(?:es)?|history|back ?story|background|past|childhood|events?|timeline|items?|weapons?|magic|religion|school|pets?|relationships|connections)\b/i

const LORE_BODY = /\b(?:is a (?:city|town|village|bar|club|gang|guild|company|kingdom|school|country|planet)|founded|years ago|brother|sister|mother|father|uncle|aunt|cousin|best friend|ex-?(?:wife|husband|girlfriend|boyfriend)|owns? (?:a|the)|located|headquarters|used to|when (?:he|she|they) (?:was|were))\b/i

const COMMON = new Set(
  'a an and are as at but by for from he her him his i if in is it its me my no not of on or our she so that the their them there they this to was we were what when where which who why will with you your after all also although always because before both despite during each even every however most never once one only other some since still then though through until while yes monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december'.split(' '),
)

const HEADING = /^\s*(?:#{1,6}\s+(.+?)\s*#*|\*\*([^*]{2,50})\*\*:?|<([A-Za-z][\w -]{0,40})>|\[([A-Z][\w '&/-]{1,40})\]|={2,}\s*(.+?)\s*={2,})\s*$/
const CLOSING = /^\s*<\/[^>]+>\s*$/
const LABEL = /^\s*(?:\*\*)?([A-Z{][\w{}'’&/ -]{1,40}?)(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/
const BULLET = /^\s*[-*•+]\s+/

interface Draft {
  heading: string
  title: string
  lines: string[]
}

function split(card: string): Draft[] {
  const drafts: Draft[] = []
  let heading = ''
  let headingLine = ''
  let open: Draft | null = null
  const start = (title: string, line?: string) => {
    open = { heading, title, lines: [] }
    // The heading goes with the first thing under it, so nothing gets lost.
    if (headingLine) open.lines.push(headingLine)
    headingLine = ''
    if (line !== undefined) open.lines.push(line)
    drafts.push(open)
  }

  for (const line of card.replace(/\r\n?/g, '\n').split('\n')) {
    if (CLOSING.test(line)) {
      open = null
      continue
    }
    const head = HEADING.exec(line)
    if (head) {
      if (headingLine) start(heading)
      heading = (head[1] ?? head[2] ?? head[3] ?? head[4] ?? head[5] ?? '').replace(/_/g, ' ').trim()
      headingLine = line.trim()
      open = null
      continue
    }
    if (!line.trim()) {
      open = null
      continue
    }
    const bullet = BULLET.test(line)
    const label = LABEL.exec(line.replace(BULLET, ''))
    const words = label ? label[1].trim().split(/\s+/).length : 9
    // "Marco: his brother" starts something new. A bullet does too when the list is about the world.
    if (label && words <= 5 && (!bullet || MOVE.test(heading))) start(label[1].trim(), line)
    else if (bullet && MOVE.test(heading)) start(heading, line)
    else if (open) (open as Draft).lines.push(line)
    else start(heading, line)
  }
  if (headingLine) start(heading)
  return drafts
}

/** The character's own name, so it never becomes a key. */
export function cardName(card: string): string {
  const match = /(?:^|\n)\s*(?:[-*•]\s*)?(?:\*\*)?(?:full )?name(?:\*\*)?\s*:(?:\*\*)?\s*([^\n,(]+)/i.exec(card) ?? /character\(\s*["“]([^"”]+)/i.exec(card)
  return match ? match[1].replace(/[*"“”]/g, '').trim() : ''
}

function findKeys(draft: Draft, name: string): string[] {
  const own = new Set(name.toLowerCase().split(/\s+/).filter(Boolean))
  const keys: string[] = []
  const add = (word: string) => {
    const key = word.toLowerCase().replace(/[’']s$/, '').replace(/^the\s+/, '').trim()
    if (key.length > 2 && !COMMON.has(key) && !key.split(' ').every((part) => own.has(part)) && !keys.includes(key)) keys.push(key)
  }

  if (draft.title && !MOVE.test(draft.title) && !STAY.test(draft.title)) add(draft.title)
  const body = draft.lines.join('\n').replace(/\{\{\w+\}\}/g, ' ')
  for (const match of body.matchAll(/\p{Lu}[\p{L}'’-]+(?:[ \t]+(?:(?:of|the)[ \t]+)*\p{Lu}[\p{L}'’-]+)*/gu)) {
    // The first word of a sentence is capital for no reason, unless it is part of a longer name.
    const before = body.slice(0, match.index).trimEnd()
    const first = !before || /[.!?:\n•*-]$/.test(before) || /\n\s*$/.test(body.slice(0, match.index))
    const words = match[0].split(/\s+/)
    while (words.length && COMMON.has(words[0].toLowerCase())) words.shift()
    if (!words.length || STAY.test(words[0]) || MOVE.test(words.join(' ')) && words.length === 1) continue
    const seen = body.split(words[0]).length - 1
    if (first && words.length === 1 && seen < 2) continue
    add(words.join(' '))
  }
  for (const match of body.matchAll(/\b(?:brother|sister|mother|father|uncle|aunt|cousin|wife|husband|childhood|prison|war|orphanage|scars?|army)\b/gi)) add(match[0])
  return keys.slice(0, 5)
}

const sentences = (text: string) =>
  text.split(/(?<=[.!?])\s+|\n/).map((part) => part.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim()).filter((part) => part.split(' ').length > 3)

function same(a: string, b: string): boolean {
  const left = new Set(a.split(' '))
  const right = new Set(b.split(' '))
  const shared = [...left].filter((word) => right.has(word)).length
  return shared / (left.size + right.size - shared) >= 0.75
}

/** Splits a card and says what has to stay on it. */
export function butcher(card: string): Cut[] {
  const name = cardName(card)
  const seen: string[] = []

  return split(card).map((draft, id) => {
    const text = draft.lines.join('\n').trim()
    const keys = findKeys(draft, name)
    const label = draft.title || draft.heading
    const about = draft.title && draft.title !== draft.heading ? draft.title : ''

    let verdict: Cut['verdict'] = 'stay'
    let why = 'Not sure, so it stays'
    if (/\{\{user\}\}/i.test(text)) why = 'It is about you'
    else if (about && STAY.test(about)) why = 'It is who they are'
    else if (MOVE.test(about) || MOVE.test(draft.heading)) [verdict, why] = ['move', 'Only matters when it comes up']
    else if (STAY.test(draft.heading)) why = 'It is who they are'
    else if (LORE_BODY.test(text) && keys.length) [verdict, why] = ['move', 'Sounds like lore']
    if (verdict === 'move' && !keys.length) [verdict, why] = ['stay', 'Lore, but it needs a key']

    const parts = sentences(text)
    const twice = parts.some((part) => seen.some((old) => same(old, part)))
    seen.push(...parts)
    return { id, title: label || text.split(/\s+/).slice(0, 4).join(' '), text, tokens: tokensIn(text), verdict, why, keys, twice }
  })
}

const moves = (cut: Cut) => cut.verdict === 'move' && cut.keys.length > 0

/** The card with the moved parts gone. */
export function trimmedCard(cuts: Cut[]): string {
  return cuts.filter((cut) => !moves(cut)).map((cut) => cut.text).join('\n\n')
}

/** One script that brings each moved part back when somebody mentions it. */
export function loreScript(cuts: Cut[], name: string): string {
  const lore = cuts.filter(moves)
  return forge({
    name: `${name || 'Card'} Lore`,
    depth: 4,
    maxTokens: Math.min(900, Math.max(300, ...lore.map((cut) => cut.tokens + 20))),
    rules: lore.map((cut) => ({ name: cut.title, words: cut.keys, unless: [], scope: 'recent', from: 0, every: 1, note: cut.text })),
  })
}
