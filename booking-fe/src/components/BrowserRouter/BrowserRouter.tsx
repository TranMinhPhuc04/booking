import { FC, useEffect, useState } from 'react'
import { Router } from 'react-router'
import type { BrowserHistory } from 'history'
import history from '../../history'
import { BrowserRouterProps } from '../../types/Components/BrowserRouterProps'

const BrowserRouter: FC<BrowserRouterProps> = ({ basename, children }) => {
  const [state, setState] = useState({
    action: history.action,
    location: history.location
  })

  useEffect(() => {
    const unlisten = history.listen(({ location, action }) => {
      setState({ location, action })
    })
    return () => unlisten()
  }, [])

  return (
    <Router
      basename={basename}
      location={state.location}
      navigationType={state.action}
      navigator={history as BrowserHistory}
    >
      {children}
    </Router>
  )
}

export default BrowserRouter
