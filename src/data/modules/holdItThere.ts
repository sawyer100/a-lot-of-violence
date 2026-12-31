import raw from '../../../hold_it_there.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('hold_it_there.js', raw)
const name = 'Hold It There'

export const holdItThere: ModuleDefinition = {
  slug: 'hold-it-there',
  name,
  theme: 'blood',
  tagline: 'Keeps a standoff, a grudge or a thing nobody will say from getting solved in one reply.',
  blurb: 'Do not resolve it yet. Let it hurt.',
  script,
  settings: [
    { key: 'HISTORY_DEPTH', value: readSetting(script, 'HISTORY_DEPTH'), meaning: 'How many recent messages it reads.' },
    { key: 'MAX_TOKENS', value: readSetting(script, 'MAX_TOKENS'), meaning: 'Biggest note it is allowed to add, roughly.' },
    { key: 'MIN_SCORE', value: readSetting(script, 'MIN_SCORE'), meaning: 'How much has to match before it says anything.' },
    { key: 'DEBUG', value: readSetting(script, 'DEBUG'), meaning: 'Logs what matched while you test.' },
  ],
  steps: buildInstallSteps({
    depth: readDepth(script),
    scriptName: name,
    marker: '[HOLD THE TENSION]',
    testMessage: 'Don\'t move, he says, hand on his gun. I almost say something, then look away.',
  }),
  completeNote: 'It needs a standoff, something left unsaid or real pressure. It never turns a scene romantic.',
}
