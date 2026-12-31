import { useId, useMemo, useState } from 'react'
import { CopyButton } from '../components/ui/CopyButton'
import { bigCard } from '../data/labExamples'
import { butcherTool } from '../data/tools'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { butcher, cardName, loreScript, tokensIn, trimmedCard, type Cut } from '../lab/butcher.ts'
import { toWords } from '../lab/forge.ts'
import { cx } from '../utils/cx'
import styles from './LabPage.module.css'

/** Paste a card, move the lore off it, get a script that brings it back. */
export function ButcherPage() {
  useDocumentTitle(butcherTool.name)
  const inputId = useId()
  const [card, setCard] = useState(bigCard)
  // What the reader changed by hand, by part. A new card starts over.
  const [changes, setChanges] = useState<Record<number, { verdict?: Cut['verdict']; keys?: string }>>({})

  const cuts = useMemo(
    () =>
      butcher(card).map((cut) => {
        const change = changes[cut.id]
        return { ...cut, verdict: change?.verdict ?? cut.verdict, keys: change?.keys !== undefined ? toWords(change.keys) : cut.keys }
      }),
    [card, changes],
  )
  const edit = (id: number, change: { verdict?: Cut['verdict']; keys?: string }) =>
    setChanges((old) => ({ ...old, [id]: { ...old[id], ...change } }))
  const write = (text: string) => {
    setCard(text)
    setChanges({})
  }

  const smaller = trimmedCard(cuts)
  const script = loreScript(cuts, cardName(card))
  const before = tokensIn(card)
  const after = tokensIn(smaller)

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>{butcherTool.name}</h1>
        <p className={styles.lead}>{butcherTool.blurb}</p>
      </header>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <div className={styles.bar}>
            <h2 className={styles.barTitle}>
              <label htmlFor={inputId}>Your card</label>
            </h2>
            <button type="button" className={styles.barAction} onClick={() => write(card ? '' : bigCard)}>
              {card ? 'Clear' : 'Example'}
            </button>
          </div>
          <textarea
            id={inputId}
            className={styles.input}
            value={card}
            onChange={(event) => write(event.target.value)}
            placeholder="Paste the personality box."
            spellCheck={false}
          />
        </section>

        <section className={styles.output} aria-label="Result">
          {cuts.length === 0 ? (
            <p className={styles.verdict}>Nothing to cut.</p>
          ) : (
            <>
              <div className={styles.weight}>
                <p className={styles.weightNumbers}>
                  <s>{before}</s> {after} <small>tokens on every message</small>
                </p>
                <div className={styles.weightBar}>
                  <i style={{ width: `${Math.min(100, (after / Math.max(1, before)) * 100)}%` }} />
                </div>
                {after > 1500 && <p className={styles.lead}>JanitorAI suggests under 1,500.</p>}
              </div>
              <div className={styles.actions}>
                <CopyButton value={smaller} label="Copy new card" subject="New card" size="large" />
                {script && <CopyButton value={script} label="Copy lore script" subject="Lore script" size="large" />}
              </div>
              {script && <p className={styles.lead}>Add it as an Advanced script. Message Depth 4.</p>}

              <ul role="list" className={styles.cuts}>
                {[...cuts].sort((a, b) => Number(b.verdict === 'move') - Number(a.verdict === 'move')).map((cut) => {
                  const moving = cut.verdict === 'move'
                  return (
                    <li key={cut.id} className={cx(styles.cut, moving && styles.cutMove)}>
                      <div className={styles.cutHead}>
                        <div>
                          <h3 className={styles.cutTitle}>{cut.title}</h3>
                          <p className={styles.cutWhy}>
                            {cut.why}, {cut.tokens} tokens{cut.twice && ', said twice'}
                          </p>
                        </div>
                        <button
                          type="button"
                          className={styles.cutToggle}
                          onClick={() => edit(cut.id, { verdict: moving ? 'stay' : 'move' })}
                        >
                          {moving ? 'Keep on card' : 'Cut it'}
                          <span className="visually-hidden">, {cut.title}</span>
                        </button>
                      </div>
                      <p className={styles.cutText}>{cut.text}</p>
                      {moving && (
                        <label className={styles.keys}>
                          {cut.keys.length ? 'Comes back when someone says' : 'Needs a word, or it stays'}
                          <input
                            className={styles.line}
                            value={changes[cut.id]?.keys ?? cut.keys.join(', ')}
                            onChange={(event) => edit(cut.id, { keys: event.target.value })}
                          />
                        </label>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
