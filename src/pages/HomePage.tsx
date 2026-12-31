import { useLayoutEffect, useRef } from 'react'
import { Catalogue } from '../components/home/Catalogue'
import { Stacks } from '../components/home/Stacks'
import { FlowingMenu } from '../components/tools/FlowingMenu'
import { Button } from '../components/ui/Button'
import { modules } from '../data/modules'
import { toHref } from '../router/hashRouter'
import { paths } from '../router/paths'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cx } from '../utils/cx'
import styles from './HomePage.module.css'

const PROMISES = [
  {
    term: 'Supplements, never replaces',
    detail: 'Adds to the scenario. Overwrites nothing.',
  },
  {
    term: 'Quiet in calm scenes',
    detail: 'Most scripts wait for their kind of scene.',
  },
  {
    term: 'No invented motives',
    detail: 'It never makes a character cruel.',
  },
  {
    term: 'Independent',
    detail: 'Use one or stack a few.',
  },
]

export function HomePage() {
  useDocumentTitle()

  const heroRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  // The headline is sized to fit the hero, which needs its width in ems.
  // Measuring it here means the words can change without touching the CSS.
  useLayoutEffect(() => {
    const measure = () => {
      const hero = heroRef.current
      const title = titleRef.current
      if (!hero || !title) return
      const em = parseFloat(getComputedStyle(title).fontSize)
      if (em > 0) hero.style.setProperty('--len', (title.offsetWidth / em).toFixed(3))
    }

    measure()
    // The display font is wider than its fallback, so measure again once it arrives.
    document.fonts.addEventListener('loadingdone', measure)
    return () => document.fonts.removeEventListener('loadingdone', measure)
  }, [])

  return (
    <>
      <section ref={heroRef} className={styles.hero} aria-labelledby="home-title">
        <div className={cx('container', styles.inner)}>
          {/* Written in normal case for screen readers; the CSS sets it in capitals. */}
          <h1 ref={titleRef} id="home-title" className={styles.title}>
            <span className={styles.line}>Violence X</span> <span className={styles.line}>Brutality!</span>
          </h1>
          <div className={styles.pitch}>
            <p>{modules.length} scripts that make your JanitorAI bots write better and hit harder.</p>
            <Button href={toHref(paths.catalogue)} size="lg" className={styles.pitchButton}>
              Browse all
            </Button>
          </div>
        </div>
      </section>

      <Catalogue />

      <Stacks />

      <section className={cx('container', styles.tools)} aria-labelledby="home-tools">
        <h2 id="home-tools" className={styles.toolsTitle}>
          Tools
        </h2>
      </section>
      <FlowingMenu />

      <section className={cx('container', styles.promise)} aria-labelledby="home-card">
        <div>
          <h2 id="home-card" className={styles.heading}>
            The character card stays in charge.
          </h2>
          <p className={styles.sub}>
            Scripts give it options. Your card decides.
          </p>
        </div>
        <dl className={styles.promiseList}>
          {PROMISES.map((item) => (
            <div key={item.term} className={styles.promiseRow}>
              <dt>{item.term}</dt>
              <dd>{item.detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
