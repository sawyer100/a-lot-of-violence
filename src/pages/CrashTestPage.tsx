import { useDeferredValue, useId, useMemo, useState } from 'react'
import { ScriptPicker } from '../components/tools/ScriptPicker'
import { Button } from '../components/ui/Button'
import { ArrowRightIcon } from '../components/ui/icons'
import { roughChat } from '../data/labExamples'
import { findModule, modules } from '../data/modules'
import { crashTool } from '../data/tools'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { parseChat } from '../lab/chat.ts'
import { crashTest } from '../lab/crash.ts'
import { toHref } from '../router/hashRouter'
import { paths } from '../router/paths'
import { cx } from '../utils/cx'
import { scriptsFromLink } from '../utils/scriptsQuery'
import styles from './LabPage.module.css'

const nameOf = (slug: string) => findModule(slug)?.name ?? slug

/** Replays a chat through the real scripts and shows who spoke up, and when. */
export function CrashTestPage() {
  useDocumentTitle(crashTool.name)
  const chatId = useId()
  const cardId = useId()
  const [chat, setChat] = useState(roughChat)
  const [card, setCard] = useState('')
  const [picked, setPicked] = useState<string[]>(() => {
    const linked = scriptsFromLink()
    return linked.length ? linked : modules.map((module) => module.slug)
  })
  const [open, setOpen] = useState(2)

  const slowChat = useDeferredValue(chat)
  const slowCard = useDeferredValue(card)
  const report = useMemo(() => {
    const scripts = picked.flatMap((slug) => {
      const found = findModule(slug)
      return found ? [{ slug, name: found.name, code: found.script.code }] : []
    })
    return crashTest(parseChat(slowChat), scripts, slowCard)
  }, [slowChat, slowCard, picked])

  const fired = picked.filter((slug) => report.turns.some((turn) => turn.hits.some((hit) => hit.slug === slug)))
  const turn = report.turns.find((item) => item.number === open) ?? report.turns[0]

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>{crashTool.name}</h1>
        <p className={styles.lead}>{crashTool.blurb}</p>
      </header>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <div className={styles.bar}>
            <h2 className={styles.barTitle}>
              <label htmlFor={chatId}>Chat</label>
            </h2>
            <button type="button" className={styles.barAction} onClick={() => setChat(chat ? '' : roughChat)}>
              {chat ? 'Clear' : 'Example'}
            </button>
          </div>
          <textarea
            id={chatId}
            className={styles.input}
            value={chat}
            onChange={(event) => setChat(event.target.value)}
            placeholder={'bot: Hello.\nme: Hi.'}
            spellCheck={false}
          />
          <label htmlFor={cardId} className={styles.label}>
            Card personality, optional
          </label>
          <textarea
            id={cardId}
            className={cx(styles.input, styles.small)}
            value={card}
            onChange={(event) => setCard(event.target.value)}
            placeholder="Cruel, guarded, proud."
            spellCheck={false}
          />
        </section>

        <section className={styles.output} aria-label="Result">
          {report.turns.length === 0 || picked.length === 0 ? (
            <p className={styles.verdict}>{picked.length === 0 ? 'Pick a script.' : 'Start a line with me:'}</p>
          ) : (
            <>
              <p className={styles.legend}>
                <span className={styles.swatch} aria-hidden="true" /> It fired. The number is tokens added.
              </p>
              <div className={styles.scroll} tabIndex={0} role="region" aria-label="Scripts by message">
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Your message</th>
                      {report.turns.map((item) => (
                        <th key={item.number} scope="col">
                          <button
                            type="button"
                            className={styles.turn}
                            aria-pressed={item === turn}
                            aria-label={`Message ${item.number}`}
                            onClick={() => setOpen(item.number)}
                          >
                            {item.number}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {fired.map((slug) => (
                      <tr key={slug}>
                        <th scope="row">{nameOf(slug)}</th>
                        {report.turns.map((item) => {
                          const hit = item.hits.find((entry) => entry.slug === slug)
                          return (
                            <td key={item.number} className={cx(hit && styles.hit)}>
                              {hit ? hit.tokens : <span className="visually-hidden">silent</span>}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row">Tokens</th>
                      {report.turns.map((item) => (
                        <td key={item.number}>{item.tokens}</td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              </div>

              {report.broken.map((item) => (
                <p key={item.slug} className={styles.broken}>
                  {nameOf(item.slug)} crashed: {item.error}
                </p>
              ))}

              {report.silent.length > 0 && (
                <div className={styles.silent}>
                  <h3>Never fired</h3>
                  <p>{report.silent.map(nameOf).join(', ')}</p>
                  {fired.length > 0 && (
                    <button type="button" className={styles.barAction} onClick={() => setPicked(fired)}>
                      Drop them
                    </button>
                  )}
                </div>
              )}

              {turn && (
                <div className={styles.notes}>
                  <h3 className={styles.quote}>{turn.message}</h3>
                  {turn.hits.length === 0 && <p>Nothing fired.</p>}
                  {turn.hits.map((hit) => (
                    <details key={hit.slug} className={styles.note}>
                      <summary>{nameOf(hit.slug)}</summary>
                      <pre>{hit.note}</pre>
                    </details>
                  ))}
                </div>
              )}

              {fired.length > 0 && (
                <Button href={toHref(paths.welderWith(fired))} size="lg" fullWidthOnMobile>
                  Weld what fired
                  <ArrowRightIcon aria-hidden="true" weight="bold" />
                </Button>
              )}
            </>
          )}
        </section>
      </div>

      <section className={styles.below}>
        <ScriptPicker selected={picked} onChange={setPicked} />
      </section>
    </div>
  )
}
