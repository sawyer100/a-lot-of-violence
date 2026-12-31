import { modules } from '../../data/modules'
import { cx } from '../../utils/cx'
import styles from './ScriptPicker.module.css'

interface ScriptPickerProps {
  selected: string[]
  onChange: (slugs: string[]) => void
}

/** Every script as a button you can switch on and off. Keeps the order you picked them in. */
export function ScriptPicker({ selected, onChange }: ScriptPickerProps) {
  const toggle = (slug: string) =>
    onChange(selected.includes(slug) ? selected.filter((item) => item !== slug) : [...selected, slug])

  return (
    <div className={styles.picker}>
      <div className={styles.head}>
        <h2 className={styles.title}>
          Scripts <span className={styles.count}>{selected.length}</span>
        </h2>
        <div className={styles.quick}>
          <button type="button" onClick={() => onChange(modules.map((module) => module.slug))}>
            All
          </button>
          <button type="button" onClick={() => onChange([])}>
            None
          </button>
        </div>
      </div>
      <ul role="list" className={styles.list}>
        {modules.map((module) => {
          const on = selected.includes(module.slug)
          return (
            <li key={module.slug}>
              <button
                type="button"
                aria-pressed={on}
                className={cx(styles.chip, on && styles.on)}
                onClick={() => toggle(module.slug)}
              >
                {module.name}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
