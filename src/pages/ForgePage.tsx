import { useEffect, useId, useMemo, useState } from 'react'
import { Button } from '../components/ui/Button'
import { CopyButton } from '../components/ui/CopyButton'
import { DownloadSimpleIcon } from '../components/ui/icons'
import { forgeTool } from '../data/tools'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { parseChat } from '../lab/chat.ts'
import { crashTest } from '../lab/crash.ts'
import { forge, toWords } from '../lab/forge.ts'
import { cx } from '../utils/cx'
import { saveText } from '../utils/saveText'
import styles from './LabPage.module.css'

interface Draft {
  id: number
  words: string
  unless: string
  scope: 'last' | 'recent'
  from: number
  every: number
  note: string
}

interface Saved {
  name: string
  depth: number
  maxTokens: number
  rules: Draft[]
}

const PRESETS: Array<{ label: string; rule: Omit<Draft, 'id'> }> = [
  {
    label: 'When a word comes up',
    rule: { words: 'gun, knife, weapon*', unless: 'toy', scope: 'last', from: 0, every: 1, note: '{{char}} has been shot before. Weapons make them go quiet and very careful.' },
  },
  {
    label: 'Slow burn',
    rule: { words: '', unless: '', scope: 'last', from: 30, every: 1, note: '{{char}} trusts {{user}} a little now. It shows in small things. They would never say it.' },
  },
  {
    label: 'Every few messages',
    rule: { words: '', unless: '', scope: 'last', from: 5, every: 6, note: 'Something small happens that nobody asked for. A call, a noise, a person.' },
  },
  {
    label: 'Secret',
    rule: { words: 'scar*, prison', unless: '', scope: 'recent', from: 0, every: 1, note: '{{char}} lies about this. The lie changes a little each time.' },
  },
]

const KEY = 'forge-draft'
const fresh: Saved = { name: 'My Script', depth: 4, maxTokens: 200, rules: [{ id: 1, ...PRESETS[0].rule }] }

/** The draft from last time. Storage can be blocked or hold something old, so check it. */
function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '') as Saved
    if (typeof saved.name !== 'string' || !Array.isArray(saved.rules)) return fresh
    const rules = saved.rules.filter((rule) => [rule?.words, rule?.unless, rule?.note].every((item) => typeof item === 'string'))
    return { ...fresh, ...saved, rules }
  } catch {
    return fresh
  }
}

/** Fill in boxes, get an Advanced script, try it before you paste it. */
export function ForgePage() {
  useDocumentTitle(forgeTool.name)
  const chatId = useId()
  const [draft, setDraft] = useState<Saved>(load)
  const [chat, setChat] = useState('bot: He looks up from the table.\n\nme: I put my gun down in front of him.')

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(draft))
    } catch {
      // Not saved. The page still works.
    }
  }, [draft])

  const code = useMemo(
    () =>
      forge({
        ...draft,
        rules: draft.rules.map((rule, index) => ({ ...rule, name: `Rule ${index + 1}`, words: toWords(rule.words), unless: toWords(rule.unless) })),
      }),
    [draft],
  )
  const last = useMemo(() => {
    if (!code) return undefined
    return crashTest(parseChat(chat), [{ slug: 'forged', name: draft.name, code }]).turns.at(-1)
  }, [code, chat, draft.name])

  const add = (rule: Omit<Draft, 'id'>) =>
    setDraft((old) => ({ ...old, rules: [...old.rules, { ...rule, id: Math.max(0, ...old.rules.map((item) => item.id)) + 1 }] }))
  const edit = (id: number, change: Partial<Draft>) =>
    setDraft((old) => ({ ...old, rules: old.rules.map((rule) => (rule.id === id ? { ...rule, ...change } : rule)) }))
  const remove = (id: number) => setDraft((old) => ({ ...old, rules: old.rules.filter((rule) => rule.id !== id) }))

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>{forgeTool.name}</h1>
        <p className={styles.lead}>{forgeTool.blurb}</p>
      </header>

      <div className={styles.grid}>
        <section className={styles.panel} aria-label="Rules">
          <label className={styles.field}>
            Name
            <input className={styles.line} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </label>
          <div className={styles.pair}>
            <label className={styles.field}>
              Message Depth
              <input className={styles.line} type="number" min={1} max={10} value={draft.depth} onChange={(event) => setDraft({ ...draft, depth: event.target.valueAsNumber || 1 })} />
            </label>
            <label className={styles.field}>
              Max tokens
              <input className={styles.line} type="number" min={20} max={4000} step={10} value={draft.maxTokens} onChange={(event) => setDraft({ ...draft, maxTokens: event.target.valueAsNumber || 20 })} />
            </label>
          </div>

          <ul role="list" className={styles.cuts}>
            {draft.rules.map((rule, index) => (
              <li key={rule.id} className={styles.cut}>
                <div className={styles.cutHead}>
                  <h2 className={styles.cutTitle}>Rule {index + 1}</h2>
                  <button type="button" className={styles.barAction} onClick={() => remove(rule.id)}>
                    Remove<span className="visually-hidden"> rule {index + 1}</span>
                  </button>
                </div>
                <label className={styles.field}>
                  When someone says
                  <input className={styles.line} value={rule.words} placeholder="Empty means always" onChange={(event) => edit(rule.id, { words: event.target.value })} />
                </label>
                <label className={styles.field}>
                  But not if
                  <input className={styles.line} value={rule.unless} onChange={(event) => edit(rule.id, { unless: event.target.value })} />
                </label>
                <label className={styles.field}>
                  Tell the bot
                  <textarea className={styles.line} value={rule.note} onChange={(event) => edit(rule.id, { note: event.target.value })} />
                </label>
                <div className={styles.pair}>
                  <label className={styles.field}>
                    Look at
                    <select className={styles.line} value={rule.scope} onChange={(event) => edit(rule.id, { scope: event.target.value === 'recent' ? 'recent' : 'last' })}>
                      <option value="last">Newest message</option>
                      <option value="recent">Recent messages</option>
                    </select>
                  </label>
                  <label className={styles.field}>
                    From message
                    <input className={styles.line} type="number" min={0} value={rule.from} onChange={(event) => edit(rule.id, { from: event.target.valueAsNumber || 0 })} />
                  </label>
                  <label className={styles.field}>
                    Every
                    <input className={styles.line} type="number" min={1} value={rule.every} onChange={(event) => edit(rule.id, { every: event.target.valueAsNumber || 1 })} />
                  </label>
                </div>
              </li>
            ))}
          </ul>

          <div className={styles.field}>
            Add a rule
            <div className={styles.presets}>
              {PRESETS.map((preset) => (
                <button key={preset.label} type="button" onClick={() => add(preset.rule)}>
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.output} aria-label="Result">
          <div className={styles.actions}>
            <CopyButton value={code} label="Copy script" subject="Script" size="large" />
            <Button variant="secondary" size="lg" onClick={() => saveText(code, 'forged.js', 'text/javascript')}>
              <DownloadSimpleIcon aria-hidden="true" weight="bold" />
              Download
            </Button>
          </div>

          <div className={cx(styles.panel, styles.wide)}>
            <div className={styles.bar}>
              <h2 className={styles.barTitle}>
                <label htmlFor={chatId}>Try it</label>
              </h2>
            </div>
            <textarea id={chatId} className={cx(styles.input, styles.small)} value={chat} onChange={(event) => setChat(event.target.value)} spellCheck={false} />
            <div aria-live="polite">
              {last?.hits.length ? <p className={styles.result}>{last.hits[0].note}</p> : <p className={styles.verdict}>{last ? 'Silent.' : 'Start a line with me:'}</p>}
            </div>
          </div>

          {code && (
            <pre className={styles.code} tabIndex={0} role="region" aria-label="Your script">
              {code}
            </pre>
          )}
        </section>
      </div>
    </div>
  )
}
