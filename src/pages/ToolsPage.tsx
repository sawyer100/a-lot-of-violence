import checkup from '../../janitor_checkup.js?raw'
import { FlowingMenu } from '../components/tools/FlowingMenu'
import { CopyButton } from '../components/ui/CopyButton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cx } from '../utils/cx'
import styles from './LabPage.module.css'

/** Not ours. Linked, never copied. */
const others = [
  { name: 'JAI Bio Builder', what: 'A better bio editor.', url: 'https://github.com/PuppyWasTaken/JAI-Bio-Builder' },
  { name: 'Chat Themes', what: 'Makes your chats look nicer.', url: 'https://github.com/PuppyWasTaken/Puppys-JanitorAI-Chat-Themes' },
  { name: 'Lorebook Compendium', what: 'What goes in a lorebook.', url: 'https://github.com/aceeenvw/lorebook-compendium' },
]

export function ToolsPage() {
  useDocumentTitle('Tools')

  return (
    <>
      <header className={cx('container', styles.page, styles.menuHead)}>
        <h1 className={styles.title}>Tools</h1>
      </header>
      <FlowingMenu />

      <div className="container">
        <section className={styles.checkup} aria-labelledby="checkup-title">
          <div>
            <h2 id="checkup-title" className={styles.barTitle}>
              Script not working?
            </h2>
            <p className={styles.lead}>Add this as an Advanced script. Send a message in Test Chat. Read the debug panel.</p>
          </div>
          <CopyButton value={checkup} label="Copy checkup" subject="Checkup script" size="large" />
        </section>

        <section className={styles.checkup} aria-labelledby="others-title">
          <h2 id="others-title" className={styles.barTitle}>
            Good stuff by other people
          </h2>
          <ul role="list" className={styles.others}>
            {others.map((item) => (
              <li key={item.url}>
                <a href={item.url} target="_blank" rel="noreferrer">
                  {item.name}
                </a>
                <span>{item.what}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
