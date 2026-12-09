// src/context/TenantContext.jsx
import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { commonSettings, TENANT, updateTenantIdHeader, USER } from '../utils/settings';
import { TenantServices } from '../services';
import { useSelector } from 'react-redux';

const TenantContext = createContext(null);

export const TenantProvider = ({ children }) => {
  const { tenant: tenantData } = useSelector(state => state.TenantReducer);
  const [tenantId, setTenantId] = useState(() => {
    // Ưu tiên lấy từ localStorage trước
    const storedTenantId = localStorage.getItem('X-Tenant-ID');
    if (storedTenantId) return storedTenantId;

    // Nếu không có trong localStorage, thử lấy từ commonSettings
    return commonSettings.getStorageJson(TENANT)?.id || '';
  });
  const [tenants, setTenants] = useState([]);

  const getTenants = async () => {
    const data = await TenantServices.fetchBrands();
    setTenants(data || []);
    commonSettings.setStorageJson(TENANT, { ...data[0], id: data[0].tenant_id });
    // if x-tenant-id and sub-do not found, set
    if (!localStorage.getItem('X-Tenant-ID') && !localStorage.getItem('sub-do')) {
      setTenantId(data[0].tenant_id);
    }

    // Chỉ set tenantId từ tenantData nếu chưa có giá trị trong localStorage
    if (!localStorage.getItem('X-Tenant-ID') && tenantData?.id) {
      setTenantId(tenantData?.id);
    }
  };

  useEffect(() => {
    getTenants();
  }, [tenantData.id]);

  useEffect(() => {
    if (tenantId) {
      const userDataLocal = commonSettings.getStorageJson(USER);
      if (userDataLocal?.role !== 'therapist') {
        updateTenantIdHeader(tenantId);
        console.log(tenants);
        const tenantSelect = tenants.find(t => t.tenant_id == tenantId);
        localStorage.setItem('sub-do', tenantSelect?.domain);
        localStorage.setItem('currency', tenantSelect?.currency);
        localStorage.setItem('X-Tenant-ID', tenantId);
      }
    }
  }, [tenantId, tenants]);

  const tenant = useMemo(
    () => tenants.find(t => t.tenant_id === tenantId) || null,
    [tenants, tenantId]
  );

  const handleChangeTenant = newId => {
    if (tenants.some(t => t.tenant_id === newId)) {
      setTenantId(newId);
    } else {
      console.warn(`Tenant ID "${newId}" không tồn tại`);
    }
  };

  return (
    <TenantContext.Provider
      value={{
        tenants,
        tenant,
        tenantId,
        getTenants,
        handleChangeTenant,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenant phải được dùng trong TenantProvider');
  return ctx;
};
