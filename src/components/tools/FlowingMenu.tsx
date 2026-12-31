import { useState, type MouseEvent } from 'react'
import { tools, type Tool } from '../../data/tools'
import { Link } from '../../router/Link'
import { cx } from '../../utils/cx'
import styles from './FlowingMenu.module.css'

/*
 * The K72 marquee menu, after the Codrops tutorial by Manoela Ilic:
 * https://tympanus.net/codrops/2021/06/30/how-to-code-the-k72-marquee-hover-animation/
 *
 * The band comes in from the edge the cursor crossed and leaves the same way.
 * The band and its contents slide in opposite directions, so the words look
 * uncovered instead of pushed in.
 */
type Edge = 'top' | 'bottom'

function closestEdge(event: MouseEvent<HTMLElement>): Edge {
  const box = event.currentTarget.getBoundingClientRect()
  return event.clientY - box.top < box.height / 2 ? 'top' : 'bottom'
}

function Row({ tool }: { tool: Tool }) {
  const [edge, setEdge] = useState<Edge>('bottom')
  const [open, setOpen] = useState(false)

  const enter = (event: MouseEvent<HTMLElement>) => {
    const row = event.currentTarget
    setEdge(closestEdge(event))
    // Let the band jump to that edge first, then slide.
    row.getBoundingClientRect()
    requestAnimationFrame(() => requestAnimationFrame(() => setOpen(row.matches(':hover'))))
  }
  const leave = (event: MouseEvent<HTMLElement>) => {
    setEdge(closestEdge(event))
    setOpen(false)
  }

  const loop = [0, 1].flatMap((half) =>
    tool.images.concat(tool.images).map((image, index) => (
      <span key={`${half}-${index}`} className={styles.piece}>
        <span className={styles.bandText}>{index % 2 ? tool.name : tool.job}</span>
        <img src={image} alt="" loading="lazy" className={styles.bandImage} />
      </span>
    )),
  )

  return (
    <li className={cx(styles.row, styles[edge], open && styles.open)} onMouseEnter={enter} onMouseLeave={leave}>
      <Link to={tool.to} className={styles.link}>
        <span className={styles.job}>{tool.job}</span>
        <span className={styles.blurb}>{tool.blurb}</span>
      </Link>
      <div className={styles.band} aria-hidden="true">
        <div className={styles.wrap}>
          <div className={styles.inner}>{loop}</div>
        </div>
      </div>
    </li>
  )
}

/** Every tool as a full-width row. */
export function FlowingMenu() {
  return (
    <ul role="list" className={styles.menu}>
      {tools.map((tool) => (
        <Row key={tool.to} tool={tool} />
      ))}
    </ul>
  )
}
