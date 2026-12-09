import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { ThemeProvider, CssBaseline } from '@mui/material'
import App from './App.tsx'
import './assets/styles/global.css'
import theme from './assets/themes'
import { BrowserRouter } from './components'
import store from './store'
import { ConfigProvider } from './components/ConfigProvider/ConfigProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <ConfigProvider>
          <Provider store={store}>
            <App />
          </Provider>
        </ConfigProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
)
