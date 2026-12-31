import { catalogueImage } from '../../data/catalogueImages'
import { impactProfileBySlug } from '../../data/impactProfiles'
import { findModule } from '../../data/modules'
import { stacks } from '../../data/stacks'
import { toHref } from '../../router/hashRouter'
import { Link } from '../../router/Link'
import { paths } from '../../router/paths'
import { cx } from '../../utils/cx'
import { Button } from '../ui/Button'
import styles from './Stacks.module.css'

/** Ready made sets of scripts, each with a link that opens it in the calculator. */
export function Stacks() {
  return (
    <section className={cx('container', styles.stacks)} aria-labelledby="stacks-title">
      <h2 id="stacks-title" className={styles.title}>
        Start with a stack
      </h2>
      <ul role="list" className={styles.list}>
        {stacks.map((stack) => {
          const tokens = stack.slugs.reduce((sum, slug) => sum + (impactProfileBySlug.get(slug)?.maxTokens ?? 0), 0)
          return (
            <li key={stack.name} className={styles.stack}>
              <div className={styles.strip} aria-hidden="true">
                {stack.slugs.map((slug) => (
                  <img key={slug} src={catalogueImage(slug)} alt="" loading="lazy" decoding="async" />
                ))}
              </div>
              <div>
                <h3 className={styles.name}>{stack.name}</h3>
                <p className={styles.blurb}>{stack.blurb}</p>
              </div>
              <ul role="list" className={styles.scripts}>
                {stack.slugs.map((slug) => (
                  <li key={slug}>
                    <Link to={paths.module(slug)} className={styles.script}>
                      {findModule(slug)?.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className={styles.cost}>
                <Button href={toHref(paths.welderWith(stack.slugs))}>
                  Weld it
                  <span className="visually-hidden">, {stack.name}</span>
                </Button>
                <Button href={toHref(paths.calculatorWith(stack.slugs))} variant="secondary">
                  Max {tokens} tokens
                  <span className="visually-hidden">, open {stack.name} in the calculator</span>
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
