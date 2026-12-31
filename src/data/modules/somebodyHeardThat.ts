import raw from '../../../somebody_heard_that.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('somebody_heard_that.js', raw)
const name = 'Somebody Heard That'

export const somebodyHeardThat: ModuleDefinition = {
  slug: 'somebody-heard-that',
  name,
  theme: 'blood',
  tagline: 'Violence in public gets noticed. People run, hide, film it, call it in or make it worse.',
  blurb: 'You fired a gun in a restaurant.',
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
    marker: '[WITNESSES]',
    testMessage: 'I fire a shot into the ceiling of the crowded bar.',
  }),
  completeNote: 'It needs both the noise and the people. A fight in an empty house gets nothing.',
}
