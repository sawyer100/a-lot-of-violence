import { useEffect, useRef, type MouseEvent } from 'react'
import styles from './App.module.css'
import { SiteFooter } from './components/layout/SiteFooter'
import { SiteHeader } from './components/layout/SiteHeader'
import { findModule } from './data/modules'
import { useTheme } from './hooks/useTheme'
import { AboutPage } from './pages/AboutPage'
import { AutopsyPage } from './pages/AutopsyPage'
import { ButcherPage } from './pages/ButcherPage'
import { CalculatorPage } from './pages/CalculatorPage'
import { CataloguePage } from './pages/CataloguePage'
import { CrashTestPage } from './pages/CrashTestPage'
import { ForgePage } from './pages/ForgePage'
import { HomePage } from './pages/HomePage'
import { ModulePage } from './pages/ModulePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PromptsPage } from './pages/PromptsPage'
import { RipperPage } from './pages/RipperPage'
import { ScraperPage } from './pages/ScraperPage'
import { ToolsPage } from './pages/ToolsPage'
import { WelderPage } from './pages/WelderPage'
import { useHashPath } from './router/hashRouter'
import { moduleSlugFromPath, paths } from './router/paths'
import { DEFAULT_THEME } from './themes/themes'
import { cx } from './utils/cx'

export default function App() {
  const pathname = useHashPath()
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  const moduleSlug = moduleSlugFromPath(pathname)
  const activeModule = moduleSlug ? findModule(moduleSlug) : undefined

  // A module page takes the module's accent. Everything else uses the home red.
  const theme = activeModule?.theme ?? DEFAULT_THEME
  useTheme(theme)

  // On a page change, start at the top and move focus into the new page.
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  const skipToContent = (event: MouseEvent<HTMLAnchorElement>) => {
    // The hash holds the route, so a normal "#main" link would navigate away.
    event.preventDefault()
    mainRef.current?.focus({ preventScroll: true })
  }

  let page
  if (pathname === paths.home) page = <HomePage />
  else if (pathname === paths.about) page = <AboutPage />
  else if (pathname === paths.scraper) page = <ScraperPage />
  else if (pathname === paths.ripper) page = <RipperPage />
  else if (pathname === paths.calculator) page = <CalculatorPage />
  else if (pathname === paths.catalogue) page = <CataloguePage />
  else if (pathname === paths.prompts) page = <PromptsPage />
  else if (pathname === paths.tools) page = <ToolsPage />
  else if (pathname === paths.autopsy) page = <AutopsyPage />
  else if (pathname === paths.crash) page = <CrashTestPage />
  else if (pathname === paths.welder) page = <WelderPage />
  else if (pathname === paths.butcher) page = <ButcherPage />
  else if (pathname === paths.forge) page = <ForgePage />
  else if (activeModule) page = <ModulePage module={activeModule} />
  else page = <NotFoundPage />

  return (
    <div className={styles.shell}>
      <a href="#main" className={styles.skip} onClick={skipToContent}>
        Skip to content
      </a>
      <SiteHeader pathname={pathname} />
      {/* The key replays the entry animation on every page change. */}
      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        key={pathname}
        className={cx(styles.main, pathname === paths.home && styles.flush)}
      >
        {page}
      </main>
      <SiteFooter />
    </div>
  )
}
