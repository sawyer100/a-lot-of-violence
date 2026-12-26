import { tools } from '../../data/tools'
import { Link } from '../../router/Link'
import { ArrowRightIcon } from '../ui/icons'
import styles from './ToolList.module.css'

/** All the tools as big rows. The whole row is the link. */
export function ToolList() {
  return (
    <ul role="list" className={styles.list}>
      {tools.map((tool) => (
        <li key={tool.to}>
          <Link to={tool.to} className={styles.row}>
            <span className={styles.name}>{tool.name}</span>
            <span className={styles.blurb}>{tool.blurb}</span>
            <ArrowRightIcon aria-hidden="true" weight="bold" className={styles.arrow} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
