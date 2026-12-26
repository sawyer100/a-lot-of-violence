import { ToolList } from '../components/tools/ToolList'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cx } from '../utils/cx'
import styles from './LabPage.module.css'

export function ToolsPage() {
  useDocumentTitle('Tools')

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>Tools</h1>
        <p className={styles.lead}>Free. No login. Your chats stay in this tab.</p>
      </header>
      <ToolList />
    </div>
  )
}
