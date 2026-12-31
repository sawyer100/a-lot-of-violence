import raw from '../../../same_guy_every_time.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('same_guy_every_time.js', raw)
const name = 'Same Guy Every Time'

export const sameGuy: ModuleDefinition = {
  slug: 'same-guy-every-time',
  name,
  theme: 'blood',
  tagline: 'For dominant and sadistic characters. Reads the card, finds what kind of cruel they are and bans the lines every bot uses.',
  blurb: 'Your sadist is not special. Fix that.',
  script,
  settings: [
    { key: 'HISTORY_DEPTH', value: readSetting(script, 'HISTORY_DEPTH'), meaning: 'How many recent messages it reads.' },
    { key: 'MAX_TOKENS', value: readSetting(script, 'MAX_TOKENS'), meaning: 'Biggest note it is allowed to add, roughly.' },
    { key: 'DEBUG', value: readSetting(script, 'DEBUG'), meaning: 'Logs what matched while you test.' },
  ],
  steps: buildInstallSteps({
    depth: readDepth(script),
    scriptName: name,
    marker: '[NOT THE SAME GUY]',
    testMessage: 'He smirks and tilts my chin up. I tell him to stop.',
    testCard: 'Dominant, sadistic.',
  }),
  completeNote: 'Needs a cruel or dominant card. Adults only. Add details to the card and it gets better.',
}
