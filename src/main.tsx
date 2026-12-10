import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bodoni-moda/wght.css'
import '@fontsource-variable/bodoni-moda/wght-italic.css'
import '@fontsource/archivo-narrow/400.css'
import '@fontsource/archivo-narrow/600.css'
import '@fontsource/archivo-narrow/700.css'
import '@fontsource/special-elite/400.css'
import './vfx/commonform-vfx/commonform-vfx.css'
import './styles.css'
import App from './App'
import IntroGate from './presentation/IntroGate'
import { installPolish } from './polish/polish'
import './polish/commonform-polish.css' // after styles.css, certificate.css (via App) and the intro bridge (via IntroGate)
import './cf11-refine.css' // CF-11: final refinement, must stay last

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IntroGate skip={new URLSearchParams(window.location.search).has('c')}>
      <App />
    </IntroGate>
  </StrictMode>,
)

installPolish()
