import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import globalEN from './global/en/translate.json';
import globalVI from './global/vi/translate.json';
import locationEN from './global/en/location.json';
import locationVI from './global/vi/location.json';
import brandEN from './global/en/brand.json';
import brandVI from './global/vi/brand.json';
import serviceEN from './global/en/service.json';
import serviceVI from './global/vi/service.json';
import serviceGroupEN from './global/en/service-group.json';
import serviceGroupVI from './global/vi/service-group.json';
import therapistEN from './global/en/therapist.json';
import therapistVI from './global/vi/therapist.json';
import roleAccessVI from './global/vi/role-access.json';
import roleAccessEN from './global/en/role-access.json';
import kpiDashboardEN from './global/en/kpi-dashboard.json';
import kpiDashboardVI from './global/vi/kpi-dashboard.json';
import bookingEN from './global/en/booking.json';
import bookingVI from './global/vi/booking.json';
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        global: {
          ...globalEN,
          location: locationEN,
          brand: brandEN,
          service: serviceEN,
          serviceGroup: serviceGroupEN,
          therapist: therapistEN,
          roleAccess: roleAccessEN,
          kpiDashboard: kpiDashboardEN,
          booking: bookingEN,
        },
      },
      vi: {
        global: {
          ...globalVI,
          location: locationVI,
          brand: brandVI,
          service: serviceVI,
          serviceGroup: serviceGroupVI,
          therapist: therapistVI,
          roleAccess: roleAccessVI,
          kpiDashboard: kpiDashboardVI,
          booking: bookingVI,
        },
      },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'vi'],
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
