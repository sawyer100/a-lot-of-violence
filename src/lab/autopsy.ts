export interface Wound {
  id: string
  name: string
  /** Slugs of the scripts that go after this. Empty means edit it by hand. */
  fix: string[]
  count: number
}

export interface Mark {
  start: number
  end: number
  id: string
}

export interface Autopsy {
  wounds: Wound[]
  /** Sorted, never overlapping. */
  marks: Mark[]
}

interface Rule {
  id: string
  name: string
  fix: string[]
  /** Fewer hits than this is normal writing. */
  min: number
  find: (text: string) => Array<[number, number]>
}

const by = (rx: RegExp) => (text: string) =>
  [...text.matchAll(rx)].map((match): [number, number] => [match.index, match.index + match[0].length])

/** Turns quoted speech into spaces of the same length, so positions still line up. */
const blankSpeech = (text: string) => text.replace(/["“][^"“”\n]*["”]/g, (quote) => ' '.repeat(quote.length))

const HIJACK =
  /\byou (?:feel|think|realize|realise|decide|say|said|reply|nod|gasp|blush|shiver|whisper|agree|smile|flinch|tremble|can't help but|find yourself|know that|want to)\b|\byour (?:heart (?:races|pounds|skips|hammers)|breath (?:hitches|catches)|cheeks (?:flush|burn)|knees (?:weaken|buckle)|mind races)\b/gi

function speeches(text: string): Array<[number, number]> {
  return by(/["“][^"“”\n]+["”]/g)(text).filter(([start, end]) => text.slice(start, end).split(/\s+/).length > 45)
}

/** The same four words in a row, used twice or more. */
function echoes(text: string): Array<[number, number]> {
  const words = [...text.matchAll(/[\p{L}\p{N}'’]+/gu)].map((match) => ({
    word: match[0].toLowerCase(),
    start: match.index,
    end: match.index + match[0].length,
  }))
  const seen = new Map<string, number[]>()
  for (let i = 0; i + 4 <= words.length; i++) {
    const key = words.slice(i, i + 4).map((item) => item.word).join(' ')
    seen.set(key, [...(seen.get(key) ?? []), i])
  }
  const spans = [...seen.values()]
    .filter((places) => places.length > 1)
    .flat()
    .sort((a, b) => a - b)
    .map((i): [number, number] => [words[i].start, words[i + 3].end])

  // Overlapping runs are one long echo, not five.
  const merged: Array<[number, number]> = []
  for (const span of spans) {
    const last = merged[merged.length - 1]
    if (last && span[0] < last[1]) last[1] = Math.max(last[1], span[1])
    else merged.push([...span])
  }
  return merged
}

/* Earlier rules win when two want the same words. */
const RULES: Rule[] = [
  { id: 'hijack', name: 'Plays your character', fix: ['hands-off-me'], min: 1, find: (text) => by(HIJACK)(blankSpeech(text)) },
  {
    id: 'smirk',
    name: 'Smirks and growls',
    fix: ['stop-fucking-smirking'],
    min: 2,
    find: by(/\b(?:smirk|growl|chuckl|purr|scoff)\w*\b|\braises? an eyebrow\b|\bjaw (?:clenche[sd]|tighten(?:s|ed))\b|\beyes (?:darken(?:s|ed)?|glint(?:s|ed)?|narrow(?:s|ed)?)\b/gi),
  },
  {
    id: 'stock',
    name: 'Stock phrases',
    fix: ['raw-cut'],
    min: 1,
    find: by(/\b(?:ozone|(?:a )?testament to|symphony|tapestry|palpable|deafening silence|unspoken|electric(?:ity)?|velvet(?:y)?|orbs|a breath (?:he|she|they|you) didn't know|time (?:seemed to )?(?:stop|stood|slow)\w*|predatory|dangerous(?:ly)? low|barely above a whisper|shivers? down)\b/gi),
  },
  {
    id: 'named',
    name: 'Names the feeling',
    fix: ['raw-cut'],
    min: 2,
    find: by(/\b(?:a|the) (?:wave|surge|flicker|pang|rush|mix|mixture|sense) of \w+/gi),
  },
  {
    id: 'simile',
    name: 'Compares everything',
    fix: ['raw-cut'],
    min: 3,
    find: by(/\b(?:like an? \w+|as if|as though|as \w+ as an?)\b/gi),
  },
  { id: 'speech', name: 'Gives speeches', fix: ['talk-like-a-person'], min: 1, find: speeches },
  { id: 'dash', name: 'Dash spam', fix: ['raw-cut'], min: 4, find: by(/\u2014|\s--\s/g) },
  { id: 'echo', name: 'Repeats itself', fix: [], min: 2, find: echoes },
]

/** Finds what is wrong with a reply and which script goes after it. */
export function autopsy(text: string): Autopsy {
  const wounds: Wound[] = []
  const marks: Mark[] = []

  for (const rule of RULES) {
    const found = rule.find(text)
    if (found.length < rule.min) continue
    wounds.push({ id: rule.id, name: rule.name, fix: rule.fix, count: found.length })
    for (const [start, end] of found) {
      if (!marks.some((mark) => start < mark.end && end > mark.start)) marks.push({ start, end, id: rule.id })
    }
  }

  return {
    wounds: wounds.sort((a, b) => b.count - a.count),
    marks: marks.sort((a, b) => a.start - b.start),
  }
}

/** Every script worth installing for these wounds, once each. */
export function treatment(wounds: Wound[]): string[] {
  return [...new Set(wounds.flatMap((wound) => wound.fix))]
}
