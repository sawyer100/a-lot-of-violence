import { paths } from '../router/paths'

/** Every tool on the site, in the order the tools page and the home page show them. */
export interface Tool {
  name: string
  blurb: string
  to: string
}

export const autopsyTool: Tool = {
  name: 'The Autopsy',
  blurb: 'Paste a bad reply. See what killed it.',
  to: paths.autopsy,
}

export const crashTool: Tool = {
  name: 'The Crash Test',
  blurb: 'Replay a chat. See which scripts fire.',
  to: paths.crash,
}

export const welderTool: Tool = {
  name: 'The Welder',
  blurb: 'Many scripts. One paste.',
  to: paths.welder,
}

export const tools: Tool[] = [
  autopsyTool,
  crashTool,
  welderTool,
  { name: 'The Calculator', blurb: 'What a stack costs in tokens.', to: paths.calculator },
  { name: 'The Ripper', blurb: 'Messy lorebook in. Clean JSON out.', to: paths.ripper },
  { name: 'The Scraper', blurb: 'See the exact prompt your bot gets.', to: paths.scraper },
]
