import raw from '../../../gravity_still_works.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('gravity_still_works.js', raw)
const name = 'Gravity Still Works'

export const gravityStillWorks: ModuleDefinition = {
  slug: 'gravity-still-works',
  name,
  theme: 'blood',
  tagline: 'Hands are full, doors are solid and things fall down. No teleporting, no spawning a knife out of nowhere.',
  blurb: 'Two hands. Four swords. Explain.',
  script,
  settings: [
    { key: 'HISTORY_DEPTH', value: readSetting(script, 'HISTORY_DEPTH'), meaning: 'How many recent messages it reads.' },
    { key: 'MAX_TOKENS', value: readSetting(script, 'MAX_TOKENS'), meaning: 'Biggest note it is allowed to add, roughly.' },
    { key: 'COMPACT_TOKENS', value: readSetting(script, 'COMPACT_TOKENS'), meaning: 'Smaller limit when Physical Momentum already added a note.' },
    { key: 'MIN_SCORE', value: readSetting(script, 'MIN_SCORE'), meaning: 'How much has to match before it says anything.' },
    { key: 'DEBUG', value: readSetting(script, 'DEBUG'), meaning: 'Logs what matched while you test.' },
  ],
  steps: buildInstallSteps({
    depth: readDepth(script),
    scriptName: name,
    marker: '[PHYSICS]',
    testMessage: 'I am holding a crate with both hands behind the locked door, and I reach for the knife across the room.',
  }),
  completeNote: 'It wakes up for full hands, barriers, falls and distance. It does not choose what anyone does.',
}
