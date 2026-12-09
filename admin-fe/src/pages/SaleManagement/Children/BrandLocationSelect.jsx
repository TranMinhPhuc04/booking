import React, { useState, useMemo } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

const BrandLocationSelect = ({ onRemove, tenants, locations }) => {
  const [selectedBrandId, setSelectedBrandId] = useState('');

  // Chuyển đổi tenants thành object để dễ dàng truy cập
  const tenantsMap = useMemo(() => {
    const map = {};
    tenants?.forEach(tenant => {
      map[tenant.tenant_id] = {
        ...tenant,
        // Chỉ lấy các location có status ACTIVE
        locations: tenant.locations?.filter(loc => loc.status === 'ACTIVE') || [],
      };
    });
    return map;
  }, [tenants]);

  // Lấy danh sách locations theo brand được chọn
  const filteredLocations = useMemo(() => {
    if (!selectedBrandId) return [];
    return tenantsMap[selectedBrandId]?.locations || [];
  }, [selectedBrandId, tenantsMap]);

  return (
    <div className="mt-3 mb-4">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <select
            className="w-full px-4 py-2.5 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm bg-white"
            value={selectedBrandId}
            onChange={e => setSelectedBrandId(e.target.value)}
          >
            <option value="">All Brands</option>
            {tenants?.map(tenant => (
              <option key={tenant.tenant_id} value={tenant.tenant_id}>
                {tenant.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <select
            className="w-full px-4 py-2.5 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm bg-white"
            defaultValue=""
            disabled={!selectedBrandId}
          >
            <option value="">All Locations</option>
            {filteredLocations.map(location => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={onRemove}
          className="p-2.5 text-gray-400 hover:text-gray-600 focus:outline-none"
          aria-label="Remove brand/location"
        >
          <DeleteOutlineIcon fontSize="small" />
        </button>
      </div>
    </div>
  );
};

export default BrandLocationSelect;
