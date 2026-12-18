import './App.css'
import './App.sections.css'
import './features.css'
import './weighin.css'
import './redesign.css'
import { useSiteDuel } from './hooks/useSiteDuel'
import SiteDuelView from './SiteDuelView'

export default function App() {
  const model = useSiteDuel()
  return <SiteDuelView model={model} />
}
