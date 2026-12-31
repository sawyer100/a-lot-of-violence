import { paths } from '../router/paths'

/** Every tool on the site, in the order the tools page and the home page show them. */
export interface Tool {
  /** The job, in plain words. This is what people read first. */
  job: string
  name: string
  blurb: string
  to: string
}

export const autopsyTool: Tool = {
  job: 'Fix a bad reply',
  name: 'The Autopsy',
  blurb: 'Paste it. See what is wrong and which script fixes it.',
  to: paths.autopsy,
}

export const crashTool: Tool = {
  job: 'Test your scripts',
  name: 'The Crash Test',
  blurb: 'Paste a chat. See which scripts fire, message by message.',
  to: paths.crash,
}

export const welderTool: Tool = {
  job: 'Join scripts together',
  name: 'The Welder',
  blurb: 'Pick a few. Paste once.',
  to: paths.welder,
}

export const tools: Tool[] = [
  autopsyTool,
  crashTool,
  welderTool,
  { job: 'Count the tokens', name: 'The Calculator', blurb: 'What your scripts cost.', to: paths.calculator },
  { job: 'Clean up a lorebook', name: 'The Ripper', blurb: 'Messy in. Clean out.', to: paths.ripper },
  { job: 'See the real prompt', name: 'The Scraper', blurb: 'What your bot actually gets.', to: paths.scraper },
]
