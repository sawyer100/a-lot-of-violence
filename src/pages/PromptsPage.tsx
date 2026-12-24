import { CopyButton } from '../components/ui/CopyButton'
import { ArrowUpRightIcon } from '../components/ui/icons'
import { prompts, promptSource } from '../data/prompts'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cx } from '../utils/cx'
import styles from './PromptsPage.module.css'

/** Prompts to paste by hand, for the things a script cannot do. */
export function PromptsPage() {
  useDocumentTitle('Prompts')

  return (
    <div className={cx('container', styles.page)}>
      <header className={styles.hero}>
        <h1 className={styles.title}>Prompts</h1>
        <p className={styles.lead}>
          Not scripts. You paste these in yourself, mostly for proxy users. They are rewritten from Akkun's prompts.
        </p>
        <a className="text-link" href={promptSource} target="_blank" rel="noreferrer">
          Akkun's originals <ArrowUpRightIcon aria-hidden="true" weight="bold" className={styles.out} />
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      </header>

      {prompts.map((prompt) => (
        <section key={prompt.id} className={styles.prompt} aria-labelledby={prompt.id}>
          <div className={styles.side}>
            <h2 id={prompt.id} className={styles.name}>
              {prompt.name}
            </h2>
            <p className={styles.where}>{prompt.where}</p>
            <p>{prompt.blurb}</p>
            <CopyButton value={prompt.text} label="Copy prompt" subject={prompt.name} size="large" />
          </div>
          <pre className={styles.text} tabIndex={0} role="region" aria-label={`${prompt.name} text`}>
            {prompt.text}
          </pre>
        </section>
      ))}
    </div>
  )
}
