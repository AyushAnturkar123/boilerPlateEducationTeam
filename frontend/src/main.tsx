// Entry point: load global styles and render App, which decides whether to show login or workouts.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Attach React to the <div id="root"> in frontend/index.html.
// The ! tells TypeScript this element exists. StrictMode adds development checks
// and can run effects an extra time during development to reveal cleanup problems.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
