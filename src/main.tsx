import '@fontsource-variable/jost'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Crash } from './components/Crash'
import { savedColorway, wearColorway } from './lib/colorway'
import './styles/index.css'

wearColorway(savedColorway())
createRoot(document.getElementById('root')!).render(
  <Crash>
    <App />
  </Crash>,
)
