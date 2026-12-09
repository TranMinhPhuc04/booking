import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../hooks';
import { Box, Typography, Stack, Button, Popover, Zoom, Fab, Dialog } from '@mui/material';
import { get, map } from 'lodash';
import { useTranslation } from 'react-i18next';
import { LocationServices } from '../../services';
import { NOTIFICATION_DELETE_LOCATION } from '../../helpers';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import CardLocation from '../../components/Card/CardLocation';
import TabMenu from '../../components/@extended/TabMenu';
import { locationTabs } from '../../constants/tabItem';
import AddIcon from '@mui/icons-material/Add';
import Container from '../../components/Container/Container';
import { useLocation } from '../../context/LocationContext';
import { useNotification } from '../../context/NotificationContext';
import { usePermissions } from '../../context/PermissionContext';
import TabsPage from '../../components/Tabs/TabsPage';
import { InputSearch, PaginationTable } from '../../components';

const LocationManagement = () => {
  const { t } = useTranslation('global');

  useTitle(t('location.title'));

  const navigate = useNavigate();
  const { notification } = useNotification();
  const {
    locations,
    fetchLocations,
    refreshLocations,
    paginationState,
    updateQueryParams,
    updatePage,
    updatePerPage,
    updateSearch,
    totalPages,
    currentPage,
    totalLocations,
    perPage,
    status,
    isBooking,
    search
  } = useLocation();
  const [popoverAnchor, setPopoverAnchor] = useState(null);
  const [selectedLocationId, setSelectedLocationId] = useState(null);
  const [errorModalOpen, setErrorModalOpen] = useState(false);

  const { canManage, canView } = usePermissions();

  const canCreate = canManage('locations', 'create');

  // Auto-refetch data khi component mount hoặc page được focus lại
  useEffect(() => {
    refreshLocations();
  }, []); // Fetch khi component mount

  // Refetch data khi user focus lại vào tab/window
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refreshLocations();
      }
    };

    const handleFocus = () => {
      refreshLocations();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshLocations]);

  const handleOpenPopover = (event, locationId) => {
    // Xử lý trường hợp event là null (khi gọi từ CardLocation)
    if (event && event.currentTarget) {
      setPopoverAnchor(event.currentTarget);
    } else {
      // Tạo một anchor element mặc định khi không có event
      const defaultAnchor = document.createElement('div');
      setPopoverAnchor(defaultAnchor);
    }
    setSelectedLocationId(locationId);
  };

  const handleClosePopover = () => {
    setPopoverAnchor(null);
    setSelectedLocationId(null);
  };

  const renderErrorModal = useCallback(() => {
    return (
      <Dialog
        open={errorModalOpen}
        onClose={() => setErrorModalOpen(false)}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
        sx={{
          '& .MuiDialog-paper': {
            backgroundColor: '#FDD1B3',
          },
        }}
      >
        <div className="flex flex-col items-end rounded-xl w-[361px] p-3 bg-[#FDD1B3] text-center">
          <div className="flex-1 mb-2">
            <div
              onClick={() => {
                setErrorModalOpen(false);
              }}
              className="rounded-full w-6 h-6 border-2 border-black text-sm cursor-pointer"
            >
              x
            </div>
          </div>
          <div>
            <div className="text-base font-semibold">{t('location.errorModal.title')}</div>
            <div className="text-sm">{t('location.errorModal.content')}</div>
          </div>
          <div className="w-full flex justify-center items-center p-3">
            <button
              onClick={() => {
                setErrorModalOpen(false);
              }}
              className="bg-[#F36F40] text-white flex justify-center items-center gap-1 w-[139px] h-12 p-4 rounded-xl"
            >
              {t('location.errorModal.close')}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }, [errorModalOpen, t]);

  const handleDeleteLocation = async (id = '') => {
    try {
      const response = await LocationServices.deleteLocation(id);
      if (response === NOTIFICATION_DELETE_LOCATION.SUCCESS) {
        notification({ message: NOTIFICATION_DELETE_LOCATION.SUCCESS, severity: 'success' });
        refreshLocations();
        handleClosePopover();
        return;
      }
      notification({ message: response, severity: 'error' });
      return;
    } catch (error) {
      console.error('Error deleting location:', error);
      notification({ message: t('location.notifications.unexpected'), severity: 'error' });
    }
  };

  // Pagination handlers sử dụng context functions
  const handlePageChange = (page) => {
    updatePage(page);
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      updatePage(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      updatePage(currentPage + 1);
    }
  };

  const renderLocationCard = () => {
    if (!locations || locations.length === 0) {
      return (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="h6" color="textSecondary">
            {t('location.empty')}
          </Typography>
        </Box>
      );
    }

    // Sử dụng locations trực tiếp vì pagination đã được xử lý ở server-side
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {map(locations, (location, index) => {
          return (
            <div key={location.id}>
              <CardLocation
                key={`${get(location, 'name')}-${index}`}
                location={location}
                setErrorModalOpen={setErrorModalOpen}
                handleOpenPopover={handleOpenPopover}
                fetchLocations={fetchLocations}
              />
            </div>
          );
        })}
      </div>
    );
  };


  return (
    <Container maxWidth="1200px !important">
      <Box sx={{ lg: { p: 3 } }} py={5}>
        <Box className="mb-4 flex justify-between">
          <TabsPage align="left" tabs={locationTabs.map((item) => {
            return {
              ...item,
              label: item.translationKey ? t(item.translationKey) : item.label,
              disabled: !canView(item.module, item.viewName),
            }
          })} />

          {/* Search Input */}
          <InputSearch
            value={search}
            onChange={updateSearch}
            placeholder={t('location.placeholders.search')}
            debounceTime={300}
          />
        </Box>
        {renderLocationCard()}

        {/* Pagination Component */}
        {totalLocations > 0 && totalPages > 1 && (
          <PaginationTable
            totalPages={totalPages}
            currentPage={currentPage}
            perPage={perPage}
            onPrevious={handlePrevious}
            onNext={handleNext}
            onPageChange={handlePageChange}
            showPageInfo={true}
          />
        )}
      </Box>
      <Popover
        open={Boolean(popoverAnchor)}
        anchorEl={popoverAnchor}
        onClose={handleClosePopover}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
      >
        <Box sx={{ p: 2 }}>
          <Typography variant="body1" sx={{ mb: 2 }}>
            {t('location.delete.confirm')}
          </Typography>
          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              color="error"
              onClick={() => handleDeleteLocation(selectedLocationId)}
            >
              {t('location.delete.action')}
            </Button>
            <Button variant="outlined" onClick={handleClosePopover}>
              {t('location.delete.cancel')}
            </Button>
          </Stack>
        </Box>
      </Popover>

      {canCreate && (
        <Zoom timeout={500} unmountOnExit in={true}>
          <Fab
            sx={{
              position: 'fixed',
              bottom: {
                md: 20,
                xs: 100,
              },
              right: 20,
              transition: 'all 0.5s ease',
              backgroundColor: '#F36F40',
              '&:hover': {
                bgcolor: '#F36F40',
              },
            }}
            onClick={() => navigate(pathRoutes.staticRoutes.createLocations.path)}
            aria-label="add"
          >
            <AddIcon sx={{ color: '#fff' }} />
          </Fab>
        </Zoom>
      )}
      {renderErrorModal()}
    </Container>
  );
};

export default LocationManagement;
