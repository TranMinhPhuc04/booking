import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Avatar,
  Divider,
  Grid,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  FormControlLabel,
  Switch,
} from '@mui/material';
import Autorenew from '@mui/icons-material/Autorenew';
import tenantServices from '../../../services/Tenant.services';
import { httpClient } from '../../../utils/settings';
import { useTenant } from './../../../context/TenantContext';
import { SaleManagementServices } from '../../../services/SaleManagement.services';
import { useNotification } from '../../../context/NotificationContext';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useLocation } from './../../../context/LocationContext';
import CardKpiMonth from '../../../components/Card/CardKpiMonth';

// ===== Constants =====
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const generateYears = () => {
  const startYear = 2024;
  const currentYear = new Date().getFullYear();
  const years = [];

  for (let year = startYear; year <= currentYear + 1; year++) {
    years.push(year);
  }

  return years;
};

const YEARS = generateYears();

function formatNumberWithCommasString(value) {
  const numberWithoutCommas = String(value ?? '').replace(/,/g, '');
  if (!numberWithoutCommas) return '';
  return numberWithoutCommas.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

const parseKpiListResponse = (res, activeLocationId) => {
  const list = res?.data?.data?.data || res?.data?.data || res?.data?.items || res?.data || [];

  const byMonth = [];
  const idMap = [];
  (Array.isArray(list) ? list : []).forEach(item => {
    const periodNumber = item.periodNumber || item.period_number || item.period || item.month;
    if (!periodNumber) return;

    const hasLocationData = (item.kpiLocations || []).some(l => l.location_id === activeLocationId);
    if (hasLocationData) {
      idMap[periodNumber] = item.id;
      byMonth[periodNumber] = item;
    }
  });
  return { byMonth, idMap };
};

const AddKPIV2 = () => {
  const { tenantId } = useTenant();
  const { notification } = useNotification();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { locations } = useLocation();

  // Core states
  const [selectedSale, setSelectedSale] = useState('');
  const [activeLocationId, setActiveLocationId] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [disabledAccount, setDisabledAccount] = useState(false);
  const [updatingDisabledStatus, setUpdatingDisabledStatus] = useState(false);

  // Data states
  const [salesStaff, setSalesStaff] = useState([]);
  const [availableLocations, setAvailableLocations] = useState([]);
  const [monthlyTargets, setMonthlyTargets] = useState({});
  const [kpiIdsByMonth, setKpiIdsByMonth] = useState({});
  const [fetchedKpisByMonth, setFetchedKpisByMonth] = useState({});
  const [assignedKpisCount, setAssignedKpisCount] = useState({});

  // Derived states
  const saleId = searchParams.get('saleId');
  const prevTenantIdRef = useRef(tenantId);

  // Initial months data
  const initialMonthsData = useMemo(() =>
    MONTHS.map((month, index) => ({
      month,
      monthIndex: index + 1,
      kpiPercentage: '',
      kpiAmount: '',
      reminder: '',
      locationKpiAmount: 0,
    })), []
  );

  const [monthsData, setMonthsData] = useState(initialMonthsData);

  // Computed values
  const selectedStaffInfo = useMemo(
    () => salesStaff.find(({ id }) => id === selectedSale),
    [selectedSale, salesStaff]
  );

  const years = useMemo(() => YEARS, []);

  // Helper functions
  const getKpiListForLocation = async (saleId, year, locationId) => {
    const res = await SaleManagementServices.getAllSaleList({
      saleId,
      year,
      timePeriod: 'month',
      locationId,
      page: 1,
      per_page: 10,
    });

    const assignedCount = res?.data?.data?.assignedKpisCount || res?.data?.assignedKpisCount || 0;
    const { byMonth, idMap } = parseKpiListResponse(res, locationId);
    return { assignedCount, byMonth, idMap };
  };

  const fetchSalesStaff = async () => {
    if (!tenantId) return;

    try {
      const response = await tenantServices.getListStaffByRole('sale');
      if (response?.data) {
        setSalesStaff(
          response.data.filter(item =>
            item.tenants.some(tenant => tenant.id === tenantId)
          )
        );
      }
    } catch (error) {
      setSalesStaff([]);
      notification({ message: 'Fetch sales staff failed', severity: 'error', duration: 3000 });
    }
  };

  const fetchMonthlyTargets = async () => {
    if (!tenantId || !activeLocationId) {
      setMonthlyTargets({});
      return;
    }

    try {
      const response = await httpClient.get('/api/targets/monthly', {
        params: {
          tenant_id: tenantId,
          location_id: activeLocationId,
          year: selectedYear,
        },
      });

      if (response?.data?.monthly) {
        const targetsMap = {};
        response.data.monthly.forEach(target => {
          targetsMap[target.month] = target.target_amount;
        });
        setMonthlyTargets(targetsMap);
      } else {
        setMonthlyTargets({});
      }
    } catch (error) {
      setMonthlyTargets({});
      notification({
        message: 'Fetch monthly targets failed',
        severity: 'error',
        duration: 3000,
      });
    }
  };

  const fetchKpisForLocation = async (locationId) => {
    if (!selectedSale || !locationId || !selectedYear) return;

    try {
      const { assignedCount, byMonth, idMap } = await getKpiListForLocation(
        selectedSale,
        selectedYear,
        locationId
      );

      setAssignedKpisCount(prev => ({
        ...prev,
        [locationId]: assignedCount,
      }));

      if (!idMap || Object.keys(idMap).length === 0) {
        setKpiIdsByMonth({});
        setFetchedKpisByMonth({});
        setMonthsData(initialMonthsData);
      } else {
        setKpiIdsByMonth(idMap);
        setFetchedKpisByMonth(byMonth);
      }

      // Fetch detailed KPI data
      const detailEntries = await Promise.allSettled(
        Object.entries(idMap).map(async ([monthIdx, id]) => {
          try {
            const detailRes = await SaleManagementServices.getKpiSaleDetail(id);
            return [Number(monthIdx), detailRes?.data?.data || detailRes?.data];
          } catch (_) {
            return [Number(monthIdx), byMonth[Number(monthIdx)]];
          }
        })
      );

      const detailsMap = {};
      detailEntries.forEach(r => {
        if (r.status === 'fulfilled') {
          const [monthIdx, detail] = r.value;
          if (monthIdx) detailsMap[Number(monthIdx)] = detail;
        }
      });

      if (Object.keys(detailsMap).length > 0) {
        setFetchedKpisByMonth(detailsMap);
      }
    } catch (e) {
      setKpiIdsByMonth({});
      setFetchedKpisByMonth({});
    }
  };

  // Reset functions
  const resetAllStates = () => {
    setSelectedSale('');
    setActiveLocationId('');
    setAvailableLocations([]);
    setMonthsData(initialMonthsData);
    setKpiIdsByMonth({});
    setFetchedKpisByMonth({});
    setAssignedKpisCount({});
    setDisabledAccount(false);
    setSalesStaff([]);
  };

  // Event handlers
  const handleToggleDisabledAccount = async (checked) => {
    if (!selectedSale) return;
    try {
      setUpdatingDisabledStatus(true);
      const payload = { active: !checked };
      await SaleManagementServices.updateKpiStatus(selectedSale, payload);
      setDisabledAccount(checked);
      notification({ message: 'Update status success', severity: 'success', duration: 3000 });
    } catch (error) {
      notification({ message: 'Update status failed', severity: 'error', duration: 3000 });
    } finally {
      setUpdatingDisabledStatus(false);
    }
  };

  const handleKPIChange = (monthIndex, field, value) => {
    setMonthsData(prev =>
      prev.map(item => (item.monthIndex === monthIndex ? { ...item, [field]: value } : item))
    );
  };

  const handleSaveMonth = async (monthIndex, values) => {
    if (!selectedSale || !activeLocationId) {
      notification({
        message: 'Please select salesperson and location',
        severity: 'error',
        duration: 3000,
      });
      return false;
    }

    const monthItem = monthsData.find(m => m.monthIndex === monthIndex);
    const payload = {
      saleId: selectedSale,
      timePeriod: 'month',
      periodNumber: monthIndex,
      year: selectedYear,
      locations: [
        {
          locationId: activeLocationId,
          value: Number(
            String(values.locationKpiAmount || monthItem?.locationKpiAmount || '0')
              .toString()
              .replace(/,/g, '')
          ),
        },
      ],
      setAsDefault: true,
    };

    const kpiAmountValue = String(values.kpiAmount).replace(/,/g, '');
    if (kpiAmountValue) {
      payload.target = Number(kpiAmountValue);
    }

    if (values.reminder !== undefined && values.reminder !== null) {
      payload.reminderDays = values.reminder === '' ? null : Number(values.reminder);
    }

    try {
      const existingId = kpiIdsByMonth[monthIndex];
      let detailId = existingId;
      let action = '';

      if (existingId) {
        const updateRes = await SaleManagementServices.updateKpiSale(existingId, payload);
        const updateFailed =
          updateRes?.data?.success === false ||
          updateRes?.data?.error ||
          updateRes?.success === false;
        if (updateFailed) {
          const errMsg = updateRes?.data?.message || updateRes?.data?.error || 'Update KPI failed';
          throw new Error(errMsg);
        }
        action = 'Update';
      } else {
        const createRes = await SaleManagementServices.createKpiSale(payload);
        detailId = createRes?.data?.data?.id || createRes?.data?.id || createRes?.data?.kpi?.id;
        const createFailed =
          !detailId ||
          createRes?.data?.success === false ||
          createRes?.data?.error ||
          createRes?.success === false;
        if (createFailed) {
          const errMsg = createRes?.data?.message || createRes?.data?.error || 'Create KPI failed';
          throw new Error(errMsg);
        }
        action = 'Create';
        if (detailId) {
          setKpiIdsByMonth(prev => ({ ...prev, [monthIndex]: detailId }));
          setAssignedKpisCount(prev => ({
            ...prev,
            [activeLocationId]: (prev[activeLocationId] || 0) + 1,
          }));
        }
      }

      if (detailId) {
        const detailRes = await SaleManagementServices.getKpiSaleDetail(detailId);
        const detail = detailRes?.data?.data || detailRes?.data;

        if (detail) {
          const totalTarget = detail.target ? Number(detail.target) : null;
          const reminderDaysVal = detail.reminderDays ?? payload.reminderDays ?? '';
          const locationVal = (() => {
            try {
              const found = (detail.kpiLocations || []).find(
                l => l.location_id === activeLocationId
              );
              return Number(found?.value || payload.locations?.[0]?.value);
            } catch (_) {
              return Number(payload.locations?.[0]?.value);
            }
          })();

          const hasLocationData = (detail.kpiLocations || []).some(
            l => l.location_id === activeLocationId
          );

          if (hasLocationData) {
            setMonthsData(prev =>
              prev.map(item =>
                item.monthIndex === monthIndex
                  ? {
                    ...item,
                    kpiAmount: totalTarget
                      ? formatNumberWithCommasString(String(totalTarget))
                      : '',
                    locationKpiAmount: locationVal,
                    kpiPercentage:
                      monthlyTargets[monthIndex] && totalTarget
                        ? (
                          (Number(totalTarget) / Number(monthlyTargets[monthIndex])) *
                          100
                        ).toFixed(2)
                        : item.kpiPercentage,
                    reminder: reminderDaysVal,
                  }
                  : item
              )
            );

            if (!kpiIdsByMonth[monthIndex] && (detail.id || detail.data?.id)) {
              const idFromDetail = detail.id || detail.data?.id;
              setKpiIdsByMonth(prev => ({ ...prev, [monthIndex]: idFromDetail }));
            }
          }

          notification({
            message: `${action} KPI month ${monthIndex} success`,
            severity: 'success',
            duration: 3000,
          });
          return true;
        }
      }
    } catch (e) {
      console.error('Save KPI failed', e);
      const serverMessage =
        e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Save KPI failed';
      notification({
        message: serverMessage,
        severity: 'error',
        duration: 3000,
      });
      return false;
    }
  };

  const handleReset = async () => {
    try {
      const resetData = await SaleManagementServices.resetKpiByLocation(
        selectedSale,
        activeLocationId,
        selectedYear,
        monthsData.map(m => m.monthIndex).join(',')
      );

      if (resetData?.data) {
        setKpiIdsByMonth({});
        setAssignedKpisCount(prev => ({
          ...prev,
          [activeLocationId]: 0,
        }));
        setMonthsData(prev => prev.map(item => ({
          ...item,
          kpiAmount: '',
          kpiPercentage: '',
          reminder: '',
          locationKpiAmount: 0,
        })));

        notification({
          message: 'Reset KPI success',
          severity: 'success',
          duration: 3000,
        });
      }
      fetchKpisForLocation(activeLocationId);
    } catch (error) {
      console.error('Reset KPI failed', error);
      notification({
        message: 'Reset KPI failed',
        severity: 'error',
        duration: 3000,
      });
    }
  };

  const handleResetMonth = async (id) => {
    if (!id) {
      notification({
        message: 'No KPI to reset',
        severity: 'error',
        duration: 3000,
      });
      return;
    }

    try {
      const resData = await SaleManagementServices.deleteKpiSale(id);

      if (resData?.data) {
        setKpiIdsByMonth({});
        setAssignedKpisCount(prev => ({
          ...prev,
          [activeLocationId]: 0,
        }));
        setMonthsData(prev => prev.map(item => ({
          ...item,
          kpiAmount: '',
          kpiPercentage: '',
          reminder: '',
          locationKpiAmount: 0,
        })));

        notification({
          message: 'Reset KPI success',
          severity: 'success',
          duration: 3000,
        });
        fetchKpisForLocation(activeLocationId);
      }
    } catch (error) {
      console.error('Reset KPI failed:', error);
      notification({
        message: 'Reset KPI failed',
        severity: 'error',
        duration: 3000,
      });
    }
  };

  const getLocationKpiCount = (locationId) => assignedKpisCount[locationId] || 0;

  const createMonthCardProps = ({ month, monthIndex, ...monthData }) => ({
    month,
    monthIndex,
    data: { month, monthIndex, ...monthData },
    onChange: handleKPIChange,
    onSave: handleSaveMonth,
    targetAmount: monthlyTargets[monthIndex],
    kpiId: kpiIdsByMonth[monthIndex],
    onReset: handleResetMonth,
    notification,
    selectedYear,
  });

  // Main initialization effect - chỉ chạy khi tenantId thay đổi
  useEffect(() => {
    if (!tenantId) return;

    // Chỉ reset khi thực sự đổi tenant
    if (prevTenantIdRef.current && prevTenantIdRef.current !== tenantId) {
      const currentParams = new URLSearchParams(searchParams);
      if (currentParams.has('saleId')) {
        currentParams.delete('saleId');
        navigate(`?${currentParams.toString()}`, { replace: true });
      }
      resetAllStates();
    }

    fetchSalesStaff();
    prevTenantIdRef.current = tenantId;
  }, [tenantId]);

  // Sync selectedSale with URL
  useEffect(() => {
    // Khi có saleId trên URL -> đồng bộ vào state
    if (saleId && salesStaff.length > 0) {
      const matched = salesStaff.find(s => s.id === saleId);
      if (matched && selectedSale !== matched.id) {
        setSelectedSale(matched.id);
      }
      return;
    }

    // Khi saleId bị xoá khỏi URL -> reset các state liên quan
    if (!saleId && selectedSale) {
      setSelectedSale('');
      setActiveLocationId('');
      setAvailableLocations([]);
      setMonthsData(initialMonthsData);
      setKpiIdsByMonth({});
      setFetchedKpisByMonth({});
      setAssignedKpisCount({});
      setDisabledAccount(false);
    }
  }, [saleId, salesStaff, selectedSale, initialMonthsData]);

  // Update disabled account status
  useEffect(() => {
    if (!selectedSale) {
      setDisabledAccount(false);
      return;
    }
    const matched = salesStaff.find(s => s.id === selectedSale);
    if (matched && matched.tenants) {
      const currentTenant = matched.tenants.find(tenant => tenant.id === tenantId);
      if (currentTenant && typeof currentTenant.kpi_active === 'boolean') {
        setDisabledAccount(!currentTenant.kpi_active);
      }
    }
  }, [selectedSale, salesStaff, tenantId]);

  // Set available locations and active location
  useEffect(() => {
    if (selectedSale && salesStaff.length > 0) {
      const sale = salesStaff.find(s => s.id === selectedSale);
      const locs = sale?.assigned_locations ?? locations;
      const activeLocs = (locs || []).filter(item => item.status === 'ACTIVE');
      setAvailableLocations(activeLocs);

      // Set first location as active if current active location is not in the list
      if (activeLocs.length > 0 && !activeLocs.some(l => l.id === activeLocationId)) {
        setActiveLocationId(activeLocs[0]?.id || '');
      }
    } else {
      setAvailableLocations([]);
      setActiveLocationId('');
    }
  }, [selectedSale, salesStaff, locations, activeLocationId]);

  // Fetch monthly targets when activeLocationId changes
  useEffect(() => {
    fetchMonthlyTargets();
  }, [activeLocationId, selectedYear]);

  // Fetch KPI data when activeLocationId changes
  useEffect(() => {
    if (selectedSale && activeLocationId && selectedYear) {
      fetchKpisForLocation(activeLocationId);
    }
  }, [selectedSale, activeLocationId, selectedYear]);

  // Update monthsData when fetchedKpisByMonth or monthlyTargets change
  useEffect(() => {
    if (!fetchedKpisByMonth || Object.keys(fetchedKpisByMonth).length === 0) {
      setMonthsData(initialMonthsData);
      return;
    }

    const filteredKpisByMonth = {};
    Object.entries(fetchedKpisByMonth).forEach(([monthIndex, kpi]) => {
      const hasLocationData = (kpi.kpiLocations || []).some(
        l => l.location_id === activeLocationId
      );
      if (hasLocationData) {
        filteredKpisByMonth[monthIndex] = kpi;
      }
    });

    setMonthsData(prev =>
      prev.map(item => {
        const kpi = filteredKpisByMonth[item.monthIndex];
        if (!kpi) {
          return {
            ...item,
            kpiAmount: '',
            kpiPercentage: '',
            reminder: '',
            locationKpiAmount: 0,
          };
        }

        const totalTarget = kpi.target;
        const reminderDaysVal = kpi.reminderDays ?? '';
        let locationVal = 0;
        try {
          const found = (kpi.kpiLocations || []).find(l => l.location_id === activeLocationId);
          locationVal = Number(found?.value);
        } catch (_) { }

        const percent = monthlyTargets[item.monthIndex] && totalTarget
          ? ((totalTarget / monthlyTargets[item.monthIndex]) * 100).toFixed(2)
          : item.kpiPercentage;

        return {
          ...item,
          kpiAmount: totalTarget ? formatNumberWithCommasString(String(totalTarget)) : '',
          kpiPercentage: percent,
          reminder: reminderDaysVal,
          locationKpiAmount: locationVal || item.locationKpiAmount,
        };
      })
    );
  }, [fetchedKpisByMonth, monthlyTargets, activeLocationId, initialMonthsData]);

  return (
    <Box sx={{ maxWidth: 1280, mx: 'auto', px: 3 }}>
      <Stack>
        <Card elevation={0} sx={{ boxShadow: 'none', border: 'none' }}>
          <CardContent sx={{ px: 0 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="center">
              <Stack direction="row" spacing={2} alignItems="center" flex={1}>
                <Box sx={{ width: 250, maxWidth: '100%' }}>
                  <Typography variant="subtitle1" color="text.primary" mb={1}>
                    Salesperson
                  </Typography>
                  <Select
                    fullWidth
                    size="small"
                    displayEmpty
                    value={selectedSale || ''}
                    onChange={e => {
                      setSelectedSale(e.target.value);
                      if (e.target.value) {
                        navigate(
                          `/tools/sale-management/create-sale-management?saleId=${e.target.value}`
                        );
                      }
                    }}
                    renderValue={selected => {
                      if (!selected) {
                        return <p style={{ color: '#999' }}>Select a salesperson</p>;
                      }
                      const selectedStaff = salesStaff.find(staff => staff.id === selected);
                      return selectedStaff
                        ? [selectedStaff.first_name, selectedStaff.last_name]
                          .filter(Boolean)
                          .join(' ')
                        : selected;
                    }}
                  >
                    {salesStaff.length === 0 ? (
                      <MenuItem disabled>No sales staff</MenuItem>
                    ) : (
                      salesStaff.map(staff => (
                        <MenuItem key={staff.id} value={staff.id}>
                          {[staff.first_name, staff.last_name].filter(Boolean).join(' ')}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </Box>
              </Stack>
            </Stack>
            {selectedSale && selectedStaffInfo && (
              <>
                <Divider sx={{ my: 2 }} />
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  alignItems={{ xs: 'flex-start', md: 'center' }}
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar
                      sx={{
                        bgcolor: '#FEF3EC',
                        color: '#F36F40',
                        width: 56,
                        height: 56,
                        fontWeight: 600,
                      }}
                    >
                      {(selectedStaffInfo?.first_name?.charAt(0) ?? '') +
                        (selectedStaffInfo?.last_name?.charAt(0) ?? '')}
                    </Avatar>
                    <Box>
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <Typography variant="h5" sx={{ fontWeight: 700, color: '#111827' }}>
                          {[selectedStaffInfo.first_name, selectedStaffInfo.last_name]
                            .filter(Boolean)
                            .join(' ')}
                        </Typography>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={disabledAccount}
                              onChange={e => handleToggleDisabledAccount(e.target.checked)}
                              disabled={updatingDisabledStatus}
                            />
                          }
                          label={
                            <Typography sx={{ color: '#414651' }}>Disabled account</Typography>
                          }
                          labelPlacement="end"
                          sx={{ m: 0 }}
                        />
                      </Stack>
                      <Typography variant="h6" sx={{ fontWeight: 400, color: '#6B7280' }}>
                        {selectedStaffInfo.email}
                      </Typography>
                    </Box>
                  </Stack>
                </Stack>
              </>
            )}

            <Box sx={{ position: 'relative', mt: 2 }}>
              {disabledAccount && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    bgcolor: 'rgba(245,245,246,0.6)',
                    zIndex: 10,
                  }}
                />
              )}
              {selectedSale && (
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  alignItems={{ xs: 'stretch', md: 'center' }}
                  justifyContent="space-between"
                  sx={{ mb: 2 }}
                  spacing={1}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      border: '1px solid #E9EAEB',
                      bgcolor: '#FAFAFA',
                      borderRadius: 2,
                      px: 1,
                      py: 1,
                      width: { xs: '100%', md: '1000px' },
                      height: '44px',
                      overflowX: 'auto',
                      overflowY: 'hidden',
                      '&::-webkit-scrollbar': {
                        height: '6px',
                      },
                      '&::-webkit-scrollbar-track': {
                        backgroundColor: '#F5F5F6',
                        borderRadius: '3px',
                      },
                      '&::-webkit-scrollbar-thumb': {
                        backgroundColor: '#D1D5DB',
                        borderRadius: '3px',
                        '&:hover': {
                          backgroundColor: '#9CA3AF',
                        },
                      },
                      '& > *': {
                        flexShrink: 0,
                      },
                    }}
                  >
                    {availableLocations.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1 }}>
                        No locations
                      </Typography>
                    ) : (
                      availableLocations.map(loc => {
                        const isActive = activeLocationId === loc.id;
                        return (
                          <Box
                            key={loc.id}
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.5,
                              bgcolor: isActive ? '#FFFFFF' : 'transparent',
                              border: isActive ? '1px solid #E9EAEB' : 'none',
                              borderRadius: 2,
                              px: 1.5,
                              py: 0.75,
                              flexShrink: 0,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <Button
                              size="small"
                              variant="text"
                              onClick={() => {
                                setActiveLocationId(loc.id);
                              }}
                              sx={{
                                textTransform: 'none',
                                minHeight: 0,
                                lineHeight: 1,
                                fontWeight: 600,
                                fontSize: 14,
                                color: isActive ? '#414651' : '#717680',
                                px: 0,
                                border: 'none',
                                '&:hover': { bgcolor: 'transparent' },
                              }}
                            >
                              {loc.name}
                            </Button>
                            {getLocationKpiCount(loc.id) > 0 && (
                              <Box
                                sx={{
                                  px: 1,
                                  py: 0.25,
                                  borderRadius: 999,
                                  bgcolor: isActive ? '#FEF3EC' : '#F5F5F6',
                                  color: isActive ? '#B93815' : '#717680',
                                  fontSize: 12,
                                  border: isActive ? '1px solid #FDD1B3' : '1px solid #E9EAEB',
                                }}
                              >
                                {`${getLocationKpiCount(loc.id)}/12 months set`}
                              </Box>
                            )}
                          </Box>
                        );
                      })
                    )}
                  </Box>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    sx={{ pointerEvents: disabledAccount ? 'none' : 'auto' }}
                  >
                    <TextField
                      size="small"
                      select
                      value={selectedYear}
                      onChange={e => setSelectedYear(Number(e.target.value))}
                      sx={{
                        width: 120,
                        '& .MuiInputBase-root': {
                          height: 44,
                          borderRadius: 2,
                          ml: 2,
                        },
                      }}
                    >
                      {years.map(y => (
                        <MenuItem key={y} value={y}>
                          {y}
                        </MenuItem>
                      ))}
                    </TextField>
                    <Button
                      size="small"
                      onClick={handleReset}
                      sx={{
                        color: '#F05123',
                        fontWeight: 600,
                        textTransform: 'none',
                        height: 44,
                        px: 1.5,
                        borderRadius: 1,
                      }}
                      startIcon={<Autorenew sx={{ color: '#F05123' }} />}
                    >
                      Reset
                    </Button>
                  </Stack>
                </Stack>
              )}
            </Box>
          </CardContent>
        </Card>

        <Box sx={{ position: 'relative' }}>
          {disabledAccount && (
            <Box
              sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(245,245,246,0.6)', zIndex: 10 }}
            />
          )}
          {selectedSale && (
            <>
              <Grid container spacing={2} sx={{ px: 0 }}>
                {monthsData.map(m => (
                  <Grid item xs={12} sm={6} md={3} key={m.monthIndex}>
                    <CardKpiMonth {...createMonthCardProps(m)} />
                  </Grid>
                ))}
              </Grid>
            </>
          )}
        </Box>
      </Stack>
    </Box>
  );
};

export default AddKPIV2;