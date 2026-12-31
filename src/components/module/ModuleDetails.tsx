import { impactProfileBySlug } from '../../data/impactProfiles'
import type { ModuleDefinition } from '../../data/types'
import { cx } from '../../utils/cx'
import { formatSize, readDepth } from '../../utils/scriptSource'
import { InstallGuide } from '../install/InstallGuide'
import styles from './ModuleDetails.module.css'

const ACTIVATION = { rare: 'Rarely', situational: 'When the scene fits', frequent: 'Often' } as const

/** Everything under the stage: what the script does, what it costs, its settings and how to install it. */
export function ModuleDetails({ module }: { module: ModuleDefinition }) {
  const profile = impactProfileBySlug.get(module.slug)

  return (
    <div className={cx('container', styles.details)}>
      <section className={styles.about} aria-label="What it does">
        <p className={styles.tagline}>{module.tagline}</p>
        <dl className={styles.facts}>
          <div>
            <dt>Message Depth</dt>
            <dd>Set it to {readDepth(module.script)}</dd>
          </div>
          {profile && (
            <>
              <div>
                <dt>Most it adds</dt>
                <dd>{profile.maxTokens} tokens</dd>
              </div>
              <div>
                <dt>Wakes up</dt>
                <dd>{ACTIVATION[profile.activation]}</dd>
              </div>
            </>
          )}
          <div>
            <dt>File size</dt>
            <dd>{formatSize(module.script.byteSize)}</dd>
          </div>
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="module-settings">
        <h2 id="module-settings" className={styles.heading}>
          Settings
        </h2>
        <dl className={styles.settings}>
          {module.settings.map((setting) => (
            <div key={setting.key}>
              <dt>
                <code>{setting.key}</code> <span>{setting.value}</span>
              </dt>
              <dd>{setting.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="module-install">
        <h2 id="module-install" className={styles.heading}>
          Install it
        </h2>
        <InstallGuide module={module} />
      </section>
    </div>
  )
}
