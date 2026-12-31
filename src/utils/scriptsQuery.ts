import { findModule } from '../data/modules'

/** Reads the scripts from a link such as #/welder?scripts=raw-cut,bloodloss */
export function scriptsFromLink(): string[] {
  const query = window.location.hash.split('?')[1] ?? ''
  const slugs = new URLSearchParams(query).get('scripts')?.split(',') ?? []
  return [...new Set(slugs)].filter((slug) => findModule(slug))
}
