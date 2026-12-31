import { useId, useMemo, useState, type ReactNode } from 'react'
import { Button } from '../components/ui/Button'
import { ArrowRightIcon } from '../components/ui/icons'
import { badReply } from '../data/labExamples'
import { findModule } from '../data/modules'
import { autopsyTool } from '../data/tools'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { autopsy, treatment, type Mark } from '../lab/autopsy.ts'
import { toHref } from '../router/hashRouter'
import { Link } from '../router/Link'
import { paths } from '../router/paths'
import { cx } from '../utils/cx'
import styles from './LabPage.module.css'

/** The reply again, with the bad parts marked. Picking a wound dims the others. */
function highlight(text: string, marks: Mark[], focus: string | null): ReactNode[] {
  const out: ReactNode[] = []
  let at = 0
  for (const mark of marks) {
    out.push(text.slice(at, mark.start))
    out.push(
      <mark key={mark.start} className={cx(styles.mark, focus !== null && focus !== mark.id && styles.dim)}>
        {text.slice(mark.start, mark.end)}
      </mark>,
    )
    at = mark.end
  }
  out.push(text.slice(at))
  return out
}

/** Paste a reply, see what is wrong with it and which script goes after it. */
export function AutopsyPage() {
  useDocumentTitle(autopsyTool.name)
  const inputId = useId()
  const [text, setText] = useState(badReply)
  const [focus, setFocus] = useState<string | null>(null)

  const report = useMemo(() => autopsy(text), [text])
  const fixes = treatment(report.wounds)
  const active = report.wounds.some((wound) => wound.id === focus) ? focus : null

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>{autopsyTool.name}</h1>
        <p className={styles.lead}>{autopsyTool.blurb}</p>
      </header>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <div className={styles.bar}>
            <h2 className={styles.barTitle}>
              <label htmlFor={inputId}>Bot reply</label>
            </h2>
            <button type="button" className={styles.barAction} onClick={() => setText(text ? '' : badReply)}>
              {text ? 'Clear' : 'Example'}
            </button>
          </div>
          <textarea
            id={inputId}
            className={styles.input}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Paste one reply or a few."
            spellCheck={false}
          />
        </section>

        <section className={styles.output} aria-label="Result">
          {!text.trim() ? (
            <p className={styles.verdict}>No body yet.</p>
          ) : report.wounds.length === 0 ? (
            <p className={styles.verdict}>Clean.</p>
          ) : (
            <>
              <ul role="list" className={styles.wounds}>
                {report.wounds.map((wound) => (
                  <li key={wound.id} className={styles.wound}>
                    <button
                      type="button"
                      className={styles.woundButton}
                      aria-pressed={active === wound.id}
                      onClick={() => setFocus(active === wound.id ? null : wound.id)}
                    >
                      <span className={styles.big}>{wound.count}</span>
                      <span className={styles.woundName}>{wound.name}</span>
                    </button>
                    {wound.fix.length ? (
                      wound.fix.map((slug) => (
                        <Link key={slug} to={paths.module(slug)} className={styles.fix}>
                          {findModule(slug)?.name}
                        </Link>
                      ))
                    ) : (
                      <span className={styles.byHand}>Edit it out</span>
                    )}
                  </li>
                ))}
              </ul>
              {fixes.length > 0 && (
                <Button href={toHref(paths.welderWith(fixes))} size="lg" fullWidthOnMobile>
                  Get the fix
                  <ArrowRightIcon aria-hidden="true" weight="bold" />
                </Button>
              )}
              <p className={styles.body}>{highlight(text, report.marks, active)}</p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
