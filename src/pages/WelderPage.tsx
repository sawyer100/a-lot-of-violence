import { useMemo, useState } from 'react'
import { ScriptPicker } from '../components/tools/ScriptPicker'
import { Button } from '../components/ui/Button'
import { CopyButton } from '../components/ui/CopyButton'
import { DownloadSimpleIcon } from '../components/ui/icons'
import { impactProfileBySlug } from '../data/impactProfiles'
import { findModule } from '../data/modules'
import { stacks } from '../data/stacks'
import { welderTool } from '../data/tools'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { weld } from '../lab/weld.ts'
import { toHref } from '../router/hashRouter'
import { paths } from '../router/paths'
import { cx } from '../utils/cx'
import { saveText } from '../utils/saveText'
import { scriptsFromLink } from '../utils/scriptsQuery'
import { formatSize, readDepth } from '../utils/scriptSource'
import styles from './LabPage.module.css'

/** Joins the scripts you pick into one file. */
export function WelderPage() {
  useDocumentTitle(welderTool.name)
  const [picked, setPicked] = useState<string[]>(() => {
    const linked = scriptsFromLink()
    return linked.length ? linked : stacks[0].slugs
  })

  const code = useMemo(
    () =>
      weld(
        picked.flatMap((slug) => {
          const found = findModule(slug)
          return found ? [{ slug, name: found.name, code: found.script.code }] : []
        }),
      ),
    [picked],
  )
  const depth = Math.max(1, ...picked.map((slug) => { const found = findModule(slug); return found ? readDepth(found.script) : 1 }))
  const tokens = picked.reduce((sum, slug) => sum + (impactProfileBySlug.get(slug)?.maxTokens ?? 0), 0)

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>{welderTool.name}</h1>
        <p className={styles.lead}>{welderTool.blurb}</p>
      </header>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <ScriptPicker selected={picked} onChange={setPicked} />
        </section>

        <section className={styles.output} aria-label="Result">
          {picked.length === 0 ? (
            <p className={styles.verdict}>Pick a script.</p>
          ) : (
            <>
              <dl className={styles.stats}>
                <div>
                  <dt>Message Depth</dt>
                  <dd>{depth}</dd>
                </div>
                <div>
                  <dt>Size</dt>
                  <dd>{formatSize(new TextEncoder().encode(code).length)}</dd>
                </div>
                <div>
                  <dt>Max tokens</dt>
                  <dd>{tokens}</dd>
                </div>
              </dl>
              <div className={styles.actions}>
                <CopyButton value={code} label="Copy it all" subject="Welded script" size="large" />
                <Button variant="secondary" size="lg" onClick={() => saveText(code, 'welded.js', 'text/javascript')}>
                  <DownloadSimpleIcon aria-hidden="true" weight="bold" />
                  Download
                </Button>
                <Button variant="secondary" size="lg" href={toHref(paths.crashWith(picked))}>
                  Crash test
                </Button>
              </div>
              <pre className={styles.code} tabIndex={0} role="region" aria-label="Welded script">
                {code}
              </pre>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
