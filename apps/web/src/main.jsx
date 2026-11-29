import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import App from './App.jsx'
import { Toaster } from 'sonner'
import OfflineBanner from './components/OfflineBanner'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <OfflineBanner />
    <Toaster position="bottom-right" richColors closeButton />
  </StrictMode>,
)

window.addEventListener("session-expired", () => {
  if (window.location.pathname !== "/login") {
    window.location.replace("/login");
  }
})

window.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault()
    document.querySelector("#truck-search")?.focus()
  }
})
