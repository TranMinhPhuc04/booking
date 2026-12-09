import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import ThemeCustomization from './themes';
import { ErrorBoundary } from 'react-error-boundary';
import { FallbackErrorBoundary, ScrollTop } from './components';
import AppRoutes from './routes/AppRoutes';
import { ImageModal } from './components/Modal/MediaModal';
import CameraCapture from './components/Camera/CameraCapture';
import { NotificationProvider } from './context/NotificationContext';
import { SaleReminderProvider } from './context/PopupSaleReminder';
import { loadUserProfile } from './store/reducers/user.reducer';
import './index.css';

const AppComponent = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Load userProfile from localStorage when app starts
    dispatch(loadUserProfile());
  }, [dispatch]);

  return (
    <ThemeCustomization>
      <NotificationProvider>
        <ScrollTop />
        <ErrorBoundary fallbackRender={FallbackErrorBoundary}>
          <AppRoutes />
          <ImageModal />
          <CameraCapture />
        </ErrorBoundary>
      </NotificationProvider>
    </ThemeCustomization>
  );
};

export default AppComponent;
