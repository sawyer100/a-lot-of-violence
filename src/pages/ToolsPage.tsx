import checkup from '../../janitor_checkup.js?raw'
import { ToolBoard } from '../components/tools/ToolBoard'
import { CopyButton } from '../components/ui/CopyButton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cx } from '../utils/cx'
import styles from './LabPage.module.css'

export function ToolsPage() {
  useDocumentTitle('Tools')

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>Tools</h1>
        <p className={styles.lead}>What do you need?</p>
      </header>
      <ToolBoard />

      <section className={styles.checkup} aria-labelledby="checkup-title">
        <div>
          <h2 id="checkup-title" className={styles.barTitle}>
            Script not working?
          </h2>
          <p className={styles.lead}>Add this as an Advanced script. Send a message in Test Chat. Read the debug panel.</p>
        </div>
        <CopyButton value={checkup} label="Copy checkup" subject="Checkup script" size="large" />
      </section>
    </div>
  )
}
