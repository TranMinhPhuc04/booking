import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { LocationServices } from '../services';
import { useTenant } from './TenantContext';

export const LocationContext = createContext(null);

export const LocationProvider = ({ children }) => {
  const { tenantId } = useTenant();
  const [locations, setLocations] = useState([]);
  const [currentLocationId, setCurrentLocationId] = useState('');

  // State duy nhất cho query params + metadata
  const [paginationState, setPaginationState] = useState({
    // Query params (input)
    status: '',
    is_booking: '',
    search: '',
    per_page: 6,
    page: 1,

    // Metadata từ server (output)
    total: 0,
    total_pages: 0
  });

  // Fetch locations mỗi khi tenant hoặc query params thay đổi
  useEffect(() => {
    fetchLocations();
  }, [tenantId, paginationState.status, paginationState.is_booking, paginationState.search, paginationState.per_page, paginationState.page]);

  const fetchLocations = async () => {
    if (tenantId) {
      try {
        // Tách query params để gửi request (loại bỏ metadata fields)
        const { total, total_pages, ...queryParams } = paginationState;

        // Xử lý search value trước khi gửi lên BE (trim + lowercase)
        const processedParams = { ...queryParams };
        if (processedParams.search && typeof processedParams.search === 'string') {
          processedParams.search = processedParams.search.trim().toLowerCase();
        }

        // Lọc bỏ empty string params trước khi gửi request
        const cleanParams = Object.fromEntries(
          Object.entries(processedParams).filter(([key, value]) => value !== '' && value !== null)
        );

        const response = await LocationServices.getAllLocations(cleanParams);

        // Cập nhật locations
        const locationData = response?.locations || [];
        setLocations(locationData);

        // Cập nhật metadata trong cùng state
        setPaginationState(prev => ({
          ...prev,
          total: response?.meta?.total || locationData.length,
          total_pages: response?.meta?.last_page || Math.ceil((response?.meta?.total || locationData.length) / prev.per_page)
        }));

        // Set current location
        if (locationData && locationData.length > 0) {
          setCurrentLocationId(locationData[0].id);
        } else {
          setCurrentLocationId('');
        }
      } catch (error) {
        console.error('Error fetching locations:', error);
        setLocations([]);
        setPaginationState(prev => ({
          ...prev,
          total: 0,
          total_pages: 0
        }));
      }
    }
  };

  // Hàm để cập nhật query params
  const updateQueryParams = useCallback((newParams) => {
    setPaginationState(prev => ({
      ...prev,
      ...newParams
    }));
  }, []);

  // Hàm để reset query params về default (giữ nguyên metadata)
  const resetQueryParams = useCallback(() => {
    setPaginationState(prev => ({
      ...prev,
      status: '',
      is_booking: '',
      search: '',
      per_page: 6,
      page: 1
    }));
  }, []);

  // Hàm để cập nhật chỉ page (cho pagination)
  const updatePage = useCallback((page) => {
    setPaginationState(prev => ({
      ...prev,
      page: page
    }));
  }, []);

  // Hàm để cập nhật per_page và reset page về 1
  const updatePerPage = useCallback((perPage) => {
    setPaginationState(prev => ({
      ...prev,
      per_page: perPage,
      page: 1 // Reset về page 1 khi thay đổi per_page
    }));
  }, []);

  // Hàm để cập nhật search và reset page về 1
  const updateSearch = useCallback((searchValue) => {
    setPaginationState(prev => ({
      ...prev,
      search: searchValue,
      page: 1 // Reset về page 1 khi search
    }));
  }, []);

  // Force refresh data - useful sau khi edit/create/delete
  const refreshLocations = useCallback(() => {
    console.log('Force refreshing locations...');
    fetchLocations();
  }, []);

  const handleChangeLocation = newLocationId => {
    if (newLocationId && locations.some(loc => loc.id === newLocationId)) {
      setCurrentLocationId(newLocationId);
    }
  };

  // Tìm location hiện tại từ danh sách
  const currentLocation = useMemo(() => {
    return locations.find(loc => loc.id === currentLocationId) || locations[0] || null;
  }, [locations, currentLocationId]);

  return (
    <LocationContext.Provider
      value={{
        // Original values
        locations,
        location: currentLocation,
        locationId: currentLocationId,
        handleChangeLocation,
        fetchLocations,

        // Pagination state (combined query params + metadata)
        paginationState,

        // Query params management functions
        updateQueryParams,
        resetQueryParams,
        updatePage,
        updatePerPage,
        updateSearch,
        refreshLocations,

        // Computed values for easy access
        totalPages: paginationState.total_pages,
        currentPage: paginationState.page,
        totalLocations: paginationState.total,
        perPage: paginationState.per_page,

        // Query filters for easy access
        status: paginationState.status,
        isBooking: paginationState.is_booking,
        search: paginationState.search,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export default LocationContext;
