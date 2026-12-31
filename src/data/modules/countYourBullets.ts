import raw from '../../../count_your_bullets.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('count_your_bullets.js', raw)
const name = 'Count Your Bullets'

export const countYourBullets: ModuleDefinition = {
  slug: 'count-your-bullets',
  name,
  theme: 'blood',
  tagline: 'Ammo runs out, blades go dull, batteries die and stamina is not infinite. Keeps track of what the story already used up.',
  blurb: 'That is the ninth shot from a revolver.',
  script,
  settings: [
    { key: 'HISTORY_DEPTH', value: readSetting(script, 'HISTORY_DEPTH'), meaning: 'How many recent messages it reads.' },
    { key: 'MAX_TOKENS', value: readSetting(script, 'MAX_TOKENS'), meaning: 'Biggest note it is allowed to add, roughly.' },
    { key: 'MIN_SCORE', value: readSetting(script, 'MIN_SCORE'), meaning: 'How much has to match before it says anything.' },
    { key: 'MANY_SHOTS', value: readSetting(script, 'MANY_SHOTS'), meaning: 'After this many narrated shots it starts pushing the empty magazine.' },
    { key: 'DEBUG', value: readSetting(script, 'DEBUG'), meaning: 'Logs what matched while you test.' },
  ],
  steps: buildInstallSteps({
    depth: readDepth(script),
    scriptName: name,
    marker: '[SUPPLIES]',
    testMessage: 'I have two bullets left and no time to reload.',
  }),
  completeNote: 'It reads what the story used. It never makes up an exact number on its own.',
}
