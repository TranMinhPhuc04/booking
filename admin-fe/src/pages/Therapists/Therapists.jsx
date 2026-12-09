import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../hooks';
import { Box, Typography, Zoom, Fab, Dialog } from '@mui/material';
import Grid from '@mui/material/Grid2';
import AddIcon from '@mui/icons-material/Add';
import { TherapistServices } from '../../services';
import { get, map } from 'lodash';
import { daysOrder } from '../../helpers';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import { useTenant } from '../../context/TenantContext';
import { therapistsTabs } from '../../constants/tabItem';
import CardTherapist from '../../components/Card/CardTherapist';
import Container from '../../components/Container/Container';
import { usePermissions } from '../../context/PermissionContext';
import TabsPage from '../../components/Tabs/TabsPage';
import { InputSearch, PaginationV2, LoadingSpinner } from '../../components';
import { useTranslation } from 'react-i18next';

const TherapistsManagement = () => {
  const { t } = useTranslation('global');

  const { canView, canManage } = usePermissions();
  const canCreate = canManage('therapists', 'create');
  useTitle(t('therapist.title'));

  const navigate = useNavigate();
  //ref component
  const { tenantId } = useTenant();
  const [therapists, setTherapists] = useState([]);
  const [search, setSearch] = useState('');
  const [openBookingModal, setOpenBookingModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Pagination states
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const PER_PAGE = 9;

  useEffect(() => {
    handleGetAllTherapists();
  }, [tenantId, page, search]);

  const handleGetAllTherapists = async () => {
    try {
      setLoading(true);
      const response = await TherapistServices.getListTherapistPagination(page, PER_PAGE, search);
      setTherapists(get(response, 'items', []) || []);
      setTotalPages(get(response, 'pagination.last_page', 1));
      setTotalItems(get(response, 'pagination.total', 0));
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  // Reset về trang 1 khi search thay đổi - dùng useCallback để tránh re-render và chỉ reset page khi search thực sự thay đổi
  const handleSearchChange = useCallback(value => {
    setSearch(prevSearch => {
      if (prevSearch !== value) {
        setPage(1);
      }
      return value;
    });
  }, []);

  const renderBookingModal = useCallback(() => {
    return (
      <Dialog
        open={openBookingModal}
        onClose={() => setOpenBookingModal(false)}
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
            <button
              type="button"
              onClick={() => {
                setOpenBookingModal(false);
              }}
              className="rounded-full w-6 h-6 border-2 border-black text-sm cursor-pointer bg-none"
            >
              x
            </button>
          </div>
          <div className="text-base font-semibold">{t('therapist.bookingModal.message')}</div>
          <div className="w-full flex justify-center items-center p-3">
            <button
              type="button"
              onClick={() => {
                setOpenBookingModal(false);
              }}
              className="bg-[#F36F40] text-white flex justify-center items-center gap-1 w-[139px] h-12 p-4 rounded-xl"
            >
              {t('therapist.bookingModal.ok')}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }, [openBookingModal]);

  const renderAvailability = availability =>
    map(daysOrder, day => {
      const dayData = get(availability, day, {});
      return (
        <Box key={day} sx={{ mb: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
            {day}:{' '}
            {get(dayData, 'status') === 'on'
              ? `${get(dayData, 'hours', t('therapist.availability.notSpecified'))} (${t('therapist.availability.break')}: ${get(dayData, 'break_time', t('therapist.availability.notSpecified'))})`
              : t('therapist.availability.off')}
          </Typography>
        </Box>
      );
    });

  const renderTherapistsCard = () =>
    map(therapists, therapist => {
      return (
        <Grid
          size={{ xs: 12, sm: 6, md: 4 }}
          key={get(therapist, 'id')}
          sx={{ display: 'flex', position: 'relative' }}
        >
          <CardTherapist
            handleGetAllTherapists={handleGetAllTherapists}
            therapist={therapist}
            setOpenBookingModal={setOpenBookingModal}
          />
        </Grid>
      );
    });

  return (
    <Container maxWidth="1200px !important">
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <TabsPage
          align
          tabs={therapistsTabs.map(item => {
            return {
              ...item,
              label: item.translationKey ? t(item.translationKey) : item.label,
              disabled: !canView(item.module, item.viewName),
            };
          })}
        />
      </Box>

      {/* Search Box */}
      <InputSearch
        value={search}
        onChange={handleSearchChange}
        placeholder={t('therapist.placeholders.search')}
        debounceTime={300}
        sx={{ mb: 4, width: '300px' }}
      />

      {/* Therapist Count */}
      <div className="mb-6">
        <p className="text-gray-600 text-2xl font-medium">
          {search
            ? `${t('therapist.list.foundPrefix')} ${totalItems} ${totalItems !== 1 ? t('therapist.list.therapistPlural') : t('therapist.list.therapistSingular')}`
            : `${t('therapist.list.totalPrefix')} ${totalItems} ${totalItems !== 1 ? t('therapist.list.therapistPlural') : t('therapist.list.therapistSingular')}`}
        </p>
      </div>

      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <LoadingSpinner />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {renderTherapistsCard()}
        </Grid>
      )}

      {/* Pagination */}
      <PaginationV2 page={page} totalPages={totalPages} onPageChange={setPage} loading={loading} />

      {renderBookingModal()}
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
            onClick={() => navigate(pathRoutes.staticRoutes.createTherapists.path)}
            aria-label="add"
          >
            <AddIcon sx={{ color: '#fff' }} />
          </Fab>
        </Zoom>
      )}
    </Container>
  );
};

export default TherapistsManagement;
