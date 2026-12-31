import raw from '../../../you_werent_there.js?raw'
import { createScriptSource, readSetting, readDepth } from '../../utils/scriptSource'
import { buildInstallSteps } from '../installFlow'
import type { ModuleDefinition } from '../types'

const script = createScriptSource('you_werent_there.js', raw)
const name = 'You Weren\'t There'

export const youWerentThere: ModuleDefinition = {
  slug: 'you-werent-there',
  name,
  theme: 'blood',
  tagline: 'Stops characters knowing secrets, thoughts and off-screen events that they never saw or heard. They can guess, and they can guess wrong.',
  blurb: 'They cannot know that. Nobody told them.',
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
    marker: '[WHO KNOWS WHAT]',
    testMessage: 'I lie to him about the money. Nobody knows I hid it while he was out.',
  }),
  completeNote: 'It needs a secret, a lie, a private thought or something done behind a back before it says anything.',
}
