import { paths } from '../router/paths'
import { catalogueImage } from './catalogueImages'

/** Every tool on the site, in the order the menu shows them. */
export interface Tool {
  /** The job, in plain words. This is what people read first. */
  job: string
  name: string
  blurb: string
  to: string
  /** Pictures that ride along in the moving band. */
  images: string[]
}

const pictures = (...slugs: string[]) => slugs.flatMap((slug) => catalogueImage(slug) ?? [])

export const autopsyTool: Tool = {
  job: 'Fix a bad reply',
  name: 'The Autopsy',
  blurb: 'See what is wrong and which script fixes it.',
  to: paths.autopsy,
  images: pictures('stop-fucking-smirking', 'talk-like-a-person'),
}

export const butcherTool: Tool = {
  job: 'Shrink a card',
  name: 'The Butcher',
  blurb: 'Cuts the lore out. Brings it back when it is mentioned.',
  to: paths.butcher,
  images: pictures('no-clean-fights', 'medieval-torture-devices'),
}

export const forgeTool: Tool = {
  job: 'Make a script',
  name: 'The Forge',
  blurb: 'No code. Test it right there.',
  to: paths.forge,
  images: pictures('count-your-bullets', 'godcomplex'),
}

export const crashTool: Tool = {
  job: 'Test scripts',
  name: 'The Crash Test',
  blurb: 'See which ones fire, message by message.',
  to: paths.crash,
  images: pictures('gravity-still-works', 'violence-and-shit'),
}

export const welderTool: Tool = {
  job: 'Join scripts',
  name: 'The Welder',
  blurb: 'Pick a few. Paste once.',
  to: paths.welder,
  images: pictures('hold-it-there', 'hands-off-me'),
}

export const tools: Tool[] = [
  autopsyTool,
  butcherTool,
  forgeTool,
  crashTool,
  welderTool,
  {
    job: 'Count tokens',
    name: 'The Calculator',
    blurb: 'What your scripts cost.',
    to: paths.calculator,
    images: pictures('grudge-ledger', 'youre-cooked'),
  },
  {
    job: 'Clean a lorebook',
    name: 'The Ripper',
    blurb: 'Messy in. Clean out.',
    to: paths.ripper,
    images: pictures('scene-aftermath', 'bloodloss'),
  },
  {
    job: 'See the prompt',
    name: 'The Scraper',
    blurb: 'What your bot actually gets.',
    to: paths.scraper,
    images: pictures('the-quiet-part', 'you-werent-there'),
  },
]
