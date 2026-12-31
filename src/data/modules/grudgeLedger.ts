import raw from '../../../grudge_ledger.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('grudge_ledger.js', raw)
const name = 'Grudge Ledger'

export const grudgeLedger: ModuleDefinition = {
  slug: 'grudge-ledger',
  name,
  theme: 'blood',
  tagline: 'Insults, betrayals, debts and favours do not get wiped after two replies. People remember and it changes how they treat you.',
  blurb: 'You broke her nose. She brought it up.',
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
    marker: '[GRUDGE LEDGER]',
    testMessage: 'You sold me out last week and you still owe me.',
  }),
  completeNote: 'It only uses history that is in the recent chat. If somebody forgives it or settles up, it lets go.',
}
