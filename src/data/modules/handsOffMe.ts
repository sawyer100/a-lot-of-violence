import raw from '../../../hands_off_me.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('hands_off_me.js', raw)
const name = 'Hands Off Me'

export const handsOffMe: ModuleDefinition = {
  slug: 'hands-off-me',
  name,
  theme: 'blood',
  tagline: 'Stops the bot writing your lines, your thoughts or your reactions. It can swing at you. You decide if it lands.',
  blurb: 'Stop letting the bot play your character.',
  script,
  settings: [
    { key: 'HISTORY_DEPTH', value: readSetting(script, 'HISTORY_DEPTH'), meaning: 'How many recent messages it reads.' },
    { key: 'MAX_TOKENS', value: readSetting(script, 'MAX_TOKENS'), meaning: 'Biggest note it is allowed to add, roughly.' },
    { key: 'DEBUG', value: readSetting(script, 'DEBUG'), meaning: 'Logs what matched while you test.' },
  ],
  steps: buildInstallSteps({
    depth: readDepth(script),
    scriptName: name,
    marker: '[HANDS OFF]',
    testMessage: 'He grabs my collar and swings at me. I try to duck.',
  }),
  completeNote: 'The short rule is there every turn. The longer lines only show up when somebody is getting touched, asked or interrupted.',
}
