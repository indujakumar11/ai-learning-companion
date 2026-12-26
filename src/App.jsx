import { useEffect } from 'react'
import { useProgress } from './hooks/useProgress.jsx'
import { useRoute } from './hooks/useRoute.js'
import { currentDay } from './services/progress/model.js'
import Layout from './components/Layout.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Welcome from './pages/Welcome.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Roadmap from './pages/Roadmap.jsx'
import AllLessons from './pages/AllLessons.jsx'
import Lesson from './pages/Lesson.jsx'
import Practice from './pages/Practice.jsx'
import Bookmarks from './pages/Bookmarks.jsx'
import Revision from './pages/Revision.jsx'
import Progress from './pages/Progress.jsx'
import Search from './pages/Search.jsx'
import More from './pages/More.jsx'
import NotFound from './pages/NotFound.jsx'

const PAGES = { dashboard: Dashboard, roadmap: Roadmap, lessons: AllLessons, practice: Practice, bookmarks: Bookmarks, revision: Revision, progress: Progress, search: Search, more: More }

export default function App() {
  const { ready, activeId, progress } = useProgress()
  const { page, args } = useRoute()
  const today = currentDay(progress)
  const { theme } = progress.prefs

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const day = page === 'today' ? today : page === 'day' ? Number(args[0]) : null
  useEffect(() => {
    if (day === null) window.scrollTo(0, 0)
  }, [page, day])

  if (!ready) return null
  if (!activeId) return <Welcome />

  let view
  if (day !== null) view = Number.isInteger(day) && day >= 1 && day <= 30 ? <Lesson key={`${activeId}-${day}`} day={day} section={args[1]} place={args[2]} /> : <NotFound />
  else {
    const Page = Object.hasOwn(PAGES, page) ? PAGES[page] : NotFound
    view = <Page />
  }
  const nav = day === null ? page : day === today ? 'today' : 'lessons'
  return (
    <Layout current={nav}>
      <ErrorBoundary key={window.location.hash}>{view}</ErrorBoundary>
    </Layout>
  )
}
