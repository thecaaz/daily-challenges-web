import { useEffect } from 'react'

const APP_NAME = 'Daily Challenges'

/** Names the browser tab after the page, "Friends · Daily Challenges"; just the app name without a `title`. */
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
    return () => { document.title = APP_NAME }
  }, [title])
}
