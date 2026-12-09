import { useLocation } from 'react-router-dom';
import { getRouteByPath } from '../constants/breadcrumbPaths';
import { useTranslation } from 'react-i18next';

export const useBreadcrumb = () => {
  const location = useLocation();
  const { t } = useTranslation('global');
  const pathnames = location.pathname.split('/').filter(Boolean);

  const breadcrumbs = pathnames.map((slug, index) => {
    const currentPath = '/' + pathnames.slice(0, index + 1).join('/');
    const route = getRouteByPath(currentPath);
    const labelKey = route?.translationKey;
    const label = labelKey ? t(labelKey) : route?.name;

    return {
      label: label || decodeURIComponent(slug),
      url: currentPath
    };
  });

  return breadcrumbs;
};


