import axios from 'axios';
// import { isNull, isEmpty } from "lodash";
import history from '../history';
import { STAGING_HOST } from '../constants/host';

const ACCESS_TOKEN = 'access_token';
const USER = 'user';
const USER_ID = 'user_id';
const ADMIN_EMAIL = 'admin_mail';
const USER_NAME = 'user_name';
const TENANT = 'tenant';
const PERMISSIONS = 'permissions';
const ROLES = 'roles';
const LOCATION_ID = 'location_id';

const currentHost = window.location.hostname;

let xTenantIdHeader = null;

export const updateTenantIdHeader = newTenantId => {
  xTenantIdHeader = newTenantId;
};

const commonSettings = {
  setStorageJson: (name, data) => {
    const result = JSON.stringify(data);
    localStorage.setItem(name, result);
  },

  setStorage(name, data, ttl) {
    if (typeof window !== 'undefined') {
      const item = { value: data };
      if (ttl) {
        item.expiry = Date.now() + ttl;
      }
      localStorage.setItem(name, JSON.stringify(item));
    }
  },

  getStorage(name) {
    if (typeof window === 'undefined') return null;

    const itemStr = localStorage.getItem(name);
    if (!itemStr) return null;

    try {
      const item = JSON.parse(itemStr);
      if (item.expiry && Date.now() > item.expiry) {
        localStorage.removeItem(name);
        return null;
      }
      return item.value;
    } catch (error) {
      console.error(`[commonSettings] Error parsing storage for key: ${name}`, error);
      return null;
    }
  },

  getStorageJson(name) {
    if (typeof window === 'undefined') return undefined;
    const itemStr = localStorage.getItem(name);
    if (!itemStr) return undefined;

    try {
      return JSON.parse(itemStr);
    } catch (error) {
      console.error(`[commonSettings] Error parsing JSON storage for key: ${name}`, error);
      return undefined;
    }
  },

  clearStorageItem(name) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(name);
    }
  },

  clearStorage() {
    if (typeof window !== 'undefined') {
      localStorage.clear();
    }
  },

  setCookieJson(name, value, hours) {
    if (typeof window !== 'undefined') {
      const date = new Date();
      date.setTime(date.getTime() + hours * 60 * 60 * 1000);
      document.cookie = `${name}=${encodeURIComponent(JSON.stringify(value))}; path=/; SameSite=None; Secure; expires=${date.toUTCString()}`;
    }
  },

  getCookieJson(name) {
    if (typeof window === 'undefined') return null;

    const nameEQ = `${name}=`;
    const cookies = document.cookie.split(';');
    for (let c of cookies) {
      c = c.trim();
      if (c.startsWith(nameEQ)) {
        try {
          return JSON.parse(decodeURIComponent(c.substring(nameEQ.length)));
        } catch (error) {
          console.error(`[commonSettings] Error parsing JSON cookie for key: ${name}`, error);
          return null;
        }
      }
    }
    return null;
  },

  getCookie(name) {
    if (typeof window === 'undefined') return null;

    const nameEQ = `${name}=`;
    const cookies = document.cookie.split(';');
    for (let c of cookies) {
      c = c.trim();
      if (c.startsWith(nameEQ)) {
        return decodeURIComponent(c.substring(nameEQ.length));
      }
    }
    return null;
  },

  eraseCookie(name) {
    if (typeof window !== 'undefined') {
      document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT; SameSite=None; Secure;`;
    }
  },

  clearCookies() {
    if (typeof window !== 'undefined') {
      for (const cookie of document.cookie.split(';')) {
        const eqPos = cookie.indexOf('=');
        const name = eqPos > -1 ? cookie.substring(0, eqPos) : cookie;
        commonSettings.eraseCookie(name.trim());
      }
    }
  },

  clearAll() {
    commonSettings.clearStorage();
    commonSettings.clearCookies();
  },
};

const tenants = {
  development: {
    hostname: STAGING_HOST.LOCALHOST,
    // domain: import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_DEV,
    domain: import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_PROD,
  },
  staging: {
    hostname: STAGING_HOST.STAGING,
    domain: import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_PROD,
  },
  production: {
    hostname: 'brand-cp.komobook.com',
    domain: import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_PROD,
  },
};

const getSubdomain = hostname => {
  const parts = hostname.split('.');
  return parts.length > 2 ? parts[0] : null;
};

const getTenantFromEnv = () => {
  const isDevHost = currentHost === STAGING_HOST.LOCALHOST || currentHost === STAGING_HOST.STAGING;

  if (isDevHost) {
    return {
      ...tenants.development,
      part: getSubdomain(tenants.development.hostname),
    };
  }

  const env = import.meta.env.MODE || 'production';

  if (!tenants[env]) {
    console.warn(`Unknown env mode: ${env}, fallback to production.`);
  } else {
    console.info(`Running in ${env} mode`);
  }

  const tenant = tenants[env] || tenants.production;

  return {
    ...tenant,
    part: getSubdomain(tenant.hostname),
  };
};

const initialTenant = getTenantFromEnv();

const httpClient = axios.create({
  baseURL: initialTenant.domain,
  timeout: 60000,
});

const isDevHost = currentHost === STAGING_HOST.LOCALHOST || currentHost === STAGING_HOST.STAGING;

const httpBookingClient = axios.create({
  baseURL: isDevHost
    ? `${import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_PROD}/api`
    : `${import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_CP_PROD}/api`,
  timeout: 30000,
});

httpBookingClient.interceptors.request.use(request => {
  const token = commonSettings.getStorage(ACCESS_TOKEN);
  // Set default Content-Type to application/json if the body contains data
  if (request.data) {
    request.headers['Content-Type'] = 'application/json';
  }

  request.headers = {
    ...request.headers,
    Accept: 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(xTenantIdHeader && { 'X-Tenant-ID': xTenantIdHeader }),
  };

  return request;
});

httpClient.interceptors.request.use(request => {
  const token = commonSettings.getStorage(ACCESS_TOKEN);
  if (token) {
    request.headers = {
      ...request.headers,
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(xTenantIdHeader && { 'X-Tenant-ID': xTenantIdHeader }),
    };
  } else {
    request.headers = {
      ...request.headers,
      Accept: 'application/json',
      ...(xTenantIdHeader && { 'X-Tenant-ID': xTenantIdHeader }),
    };
  }
  return request;
});

httpClient.interceptors.response.use(
  response => {
    // Any status code that lie within the range of 2xx cause this function to trigger
    // Do something with response data
    return response;
  },
  error => {
    // Hàm cấu hình cho tất cả lỗi nhận về
    if (error.response?.status === 400 || error.response?.status === 404) {
      // Chuyển hướng trang về trang chủ
      // history.push('/');
    }

    if (error.response?.status === 401 || error.response?.status === 403) {
      history.push('/login');
    }

    return Promise.reject(error);
  }
);

export {
  httpClient,
  httpBookingClient,
  commonSettings,
  ACCESS_TOKEN,
  USER,
  USER_ID,
  ADMIN_EMAIL,
  USER_NAME,
  TENANT,
  PERMISSIONS,
  ROLES,
  LOCATION_ID,
};
