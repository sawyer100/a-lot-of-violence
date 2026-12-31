import type { ReactNode } from 'react'
import { tools } from '../../data/tools'
import { Link } from '../../router/Link'
import { paths } from '../../router/paths'
import { cx } from '../../utils/cx'
import { ArrowRightIcon } from '../ui/icons'
import styles from './ToolBoard.module.css'

/* A small picture of what each tool does. Decoration only, so screen readers skip it. */
const GRID = [
  [0, 1, 1, 1],
  [1, 1, 0, 1],
  [0, 0, 1, 1],
  [1, 0, 0, 0],
]

const pictures: Record<string, ReactNode> = {
  [paths.autopsy]: (
    <span className={styles.reply}>
      He <mark>smirks</mark>, his voice <mark>dangerously low</mark>. <mark>You feel</mark> a shiver.{' '}
      <mark>You nod.</mark>
    </span>
  ),
  [paths.crash]: (
    <span className={styles.cells}>
      {GRID.flat().map((on, index) => (
        <i key={index} className={cx(on === 1 && styles.on)} />
      ))}
    </span>
  ),
  [paths.welder]: (
    <span className={styles.weld}>
      <span>Hands Off Me</span>
      <b>+</b>
      <span>Raw Cut</span>
      <b>+</b>
      <span>Bloodloss</span>
      <b>=</b>
      <span className={styles.one}>one script</span>
    </span>
  ),
  [paths.calculator]: (
    <span className={styles.meter}>
      <strong>495</strong>
      <i />
    </span>
  ),
  [paths.ripper]: (
    <span className={styles.lines}>
      <i />
      <i />
      <i />
      <i />
    </span>
  ),
  [paths.scraper]: <span className={styles.term}>{'> system: You are...\n> user: hi'}</span>,
}

const looks: Record<string, string> = {
  [paths.autopsy]: styles.paper,
  [paths.crash]: styles.dark,
  [paths.welder]: styles.red,
}

/** Every tool as its own panel: the job in plain words, and a picture of it. */
export function ToolBoard() {
  return (
    <ul role="list" className={styles.board}>
      {tools.map((tool) => (
        <li key={tool.to} className={cx(styles.cell, looks[tool.to] ?? styles.small)}>
          <Link to={tool.to} className={styles.link}>
            <span className={styles.text}>
              <span className={styles.job}>
                {tool.job}
                <ArrowRightIcon aria-hidden="true" weight="bold" />
              </span>
              <span className={styles.blurb}>{tool.blurb}</span>
              <span className={styles.name}>{tool.name}</span>
            </span>
            <span className={styles.picture} aria-hidden="true">
              {pictures[tool.to]}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
