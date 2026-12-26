import { site } from './site'

/*
 * The ripper is the code in src/ripper. This file only holds the words the
 * site shows about it. If the ripper learns a new input format, add it here.
 */

export interface RipperInput {
  term: string
  /** Rich text. See the marks listed in types.ts. */
  detail: string
}

const accepts: RipperInput[] = [
  {
    term: 'JSON exports',
    detail: 'Lorebooks, World Info, character cards, saved scripts.',
  },
  {
    term: 'JavaScript',
    detail: 'Read, never run. Values made at runtime are skipped and listed.',
  },
  {
    term: 'Plain text',
    detail: 'Split by `Name:`, `Keys:`, `## headings` or `---`. Otherwise one entry per paragraph.',
  },
  {
    term: 'Assembled prompts',
    detail: 'Scraper output or pasted prompts. Tags become entries.',
  },
]

/** Loaded by the "Try an example" button. Small on purpose, and shows two input styles side by side. */
const example = `Name: The Harbor
Keys: harbor, docks
Category: place
Order: 10
A crowded harbor that smells of tar. The chain goes up at dusk.

Name: Captain Voss
Keys: voss, the captain
Runs the night watch. Limps on her left leg since the fire.
---
A loose note with no name or keys.
`

export const ripper = {
  name: 'The Ripper',
  /** One sentence for the home page and the top of the ripper page. */
  blurb: 'Messy lorebook in. Clean JSON out.',
  /** Shown next to the input. What it does not do matters as much as what it does. */
  privacy:
    'Nothing leaves this tab. Only use data you are allowed to have.',
  folderUrl: `${site.repoUrl}/tree/main/src/ripper`,
  accepts,
  example,
  /** Files larger than this are refused instead of freezing the tab. */
  maxFileBytes: 5 * 1024 * 1024,
}
