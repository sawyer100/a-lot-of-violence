import raw from '../../../talk_like_a_person.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('talk_like_a_person.js', raw)
const name = 'Talk Like A Person'

export const talkLikeAPerson: ModuleDefinition = {
  slug: 'talk-like-a-person',
  name,
  theme: 'blood',
  tagline: 'Cuts the villain monologue. People interrupt, trail off, dodge the question and say it badly.',
  blurb: 'No speeches. People do not talk like that.',
  script,
  settings: [
    { key: 'HISTORY_DEPTH', value: readSetting(script, 'HISTORY_DEPTH'), meaning: 'How many recent messages it reads.' },
    { key: 'MAX_TOKENS', value: readSetting(script, 'MAX_TOKENS'), meaning: 'Biggest note it is allowed to add, roughly.' },
    { key: 'MIN_SCORE', value: readSetting(script, 'MIN_SCORE'), meaning: 'How much has to match before it says anything.' },
    { key: 'SPEECH_WORDS', value: readSetting(script, 'SPEECH_WORDS'), meaning: 'A single quoted line this long counts as a monologue.' },
    { key: 'DEBUG', value: readSetting(script, 'DEBUG'), meaning: 'Logs what matched while you test.' },
  ],
  steps: buildInstallSteps({
    depth: readDepth(script),
    scriptName: name,
    marker: '[REAL SPEECH]',
    testMessage: 'Start talking. Tell me what happened, he shouts at her.',
  }),
  completeNote: 'It waits for a real conversation, a demand for answers or a speech.',
}
