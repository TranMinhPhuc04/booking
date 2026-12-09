import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import 'slick-carousel/slick/slick.css'
import 'slick-carousel/slick/slick-theme.css'
import App from './App.tsx'
import { ConfigProvider } from './context/ConfigContext.tsx'

import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { store, persistor } from './store'
import { ModalProvider } from './context/ModalContext.tsx'
import { displayConsoleArt } from './utils/console-art'

// Đọc version từ biến môi trường Vite (cần prefix VITE_)
const APP_VERSION = (import.meta as any).env?.VITE_APP_VERSION || ''

const handleClearStorageOnNewDeploy = () => {
  // Chỉ xử lý khi có APP_VERSION hợp lệ
  if (!APP_VERSION) return
  const storedVersion = localStorage.getItem('APP_VERSION')
  if (storedVersion !== APP_VERSION) {
    localStorage.clear()
    localStorage.setItem('APP_VERSION', APP_VERSION)
  }
}

handleClearStorageOnNewDeploy()

// Display console art on app load
displayConsoleArt()

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Provider store={store}>
      <PersistGate loading={<div>Loading...</div>} persistor={persistor}>
        <ConfigProvider>
          <ModalProvider>
            <App />
          </ModalProvider>
        </ConfigProvider>
      </PersistGate>
    </Provider>
  </BrowserRouter>
)
