import { commonSettings } from '../utils/settings';

const handleLogout = () => {
  commonSettings.clearStorage();
  window.location.reload();
};

export { handleLogout };
