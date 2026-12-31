import raw from '../../../world_doesnt_wait.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('world_doesnt_wait.js', raw)
const name = 'World Doesn\'t Wait'

export const worldDoesntWait: ModuleDefinition = {
  slug: 'world-doesnt-wait',
  name,
  theme: 'blood',
  tagline: 'When the scene stalls or you give it almost nothing, the characters go after what they want and the world makes the next move.',
  blurb: 'Send two words. Something still happens.',
  script,
  settings: [
    { key: 'HISTORY_DEPTH', value: readSetting(script, 'HISTORY_DEPTH'), meaning: 'How many recent messages it reads.' },
    { key: 'MAX_TOKENS', value: readSetting(script, 'MAX_TOKENS'), meaning: 'Biggest note it is allowed to add, roughly.' },
    { key: 'MIN_SCORE', value: readSetting(script, 'MIN_SCORE'), meaning: 'How much has to match before it says anything.' },
    { key: 'SHORT_REPLY_WORDS', value: readSetting(script, 'SHORT_REPLY_WORDS'), meaning: 'A newest message with this many words or fewer counts as a stalled turn.' },
    { key: 'DEBUG', value: readSetting(script, 'DEBUG'), meaning: 'Logs what matched while you test.' },
  ],
  steps: buildInstallSteps({
    depth: readDepth(script),
    scriptName: name,
    marker: '[WORLD MOVES]',
    testMessage: 'I say nothing.',
  }),
  completeNote: 'A full, busy message keeps it quiet. Short replies, silence and flat refusals wake it up.',
}
