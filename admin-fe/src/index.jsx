import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from './components';
import AppComponent from './App';
import store from './store';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './i18n';


// src/index.jsx hoặc App.jsx
const APP_VERSION = import.meta.env.PUBLIC_APP_VERSION; // Nên lấy từ process.env.REACT_APP_VERSION

const handleClearStorageOnNewDeploy = () => {
  const storedVersion = localStorage.getItem('APP_VERSION');
  if (storedVersion !== APP_VERSION) {
    localStorage.clear();
    // Nếu dùng sessionStorage hoặc IndexedDB thì clear tương tự
    localStorage.setItem('APP_VERSION', APP_VERSION);
  }
};

handleClearStorageOnNewDeploy();

const root = createRoot(document.getElementById('root'));
root.render(
  // <StrictMode>
  <Provider store={store}>
    <BrowserRouter>
      <AppComponent />
    </BrowserRouter>
  </Provider>
  // </StrictMode>
);
