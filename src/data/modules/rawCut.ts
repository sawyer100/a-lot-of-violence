import raw from '../../../raw_cut.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('raw_cut.js', raw)
const name = 'Raw Cut'

export const rawCut: ModuleDefinition = {
  slug: 'raw-cut',
  name,
  theme: 'blood',
  tagline: 'Notices purple prose, dash spam, comparisons for everything and feelings explained out loud, then tells the bot to knock it off.',
  blurb: 'Cut the poetry. Just say what happened.',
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
    marker: '[RAW CUT]',
    testMessage: 'It was like a storm, like a knife, as if the air broke, as though time stopped, like a dream.',
  }),
  completeNote: 'Every habit has a count it has to hit first, so normal writing is left alone.',
}
