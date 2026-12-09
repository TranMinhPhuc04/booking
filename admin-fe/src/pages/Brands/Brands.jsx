import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../hooks';
import { Box, Typography, Stack, Button, Popover, Zoom, Fab } from '@mui/material';
import { get, map } from 'lodash';
import { useTranslation } from 'react-i18next';
import CardBrand from '../../components/Card/CardBrand';
import TabMenu from '../../components/@extended/TabMenu';
import { locationTabs } from '../../constants/tabItem';
import AddIcon from '@mui/icons-material/Add';
import Container from '../../components/Container/Container';
import { useNotification } from '../../context/NotificationContext';
import { useTenant } from '../../context/TenantContext';
import { usePermissions } from '../../context/PermissionContext';
import TabsPage from '../../components/Tabs/TabsPage';

const Brands = () => {
  const { t } = useTranslation('global');
  useTitle('Brand Management');
  const { canView, canManage } = usePermissions()
  const canCreate = canManage('brands', 'create');
  const navigate = useNavigate();
  const { tenants, getTenants } = useTenant();
  const { notification } = useNotification();
  const [popoverAnchor, setPopoverAnchor] = useState(null);
  const [selectedBrandId, setSelectedBrandId] = useState(null);

  const handleOpenPopover = (event, brandId) => {
    setPopoverAnchor(event.currentTarget);
    setSelectedBrandId(brandId);
  };

  const handleClosePopover = () => {
    setPopoverAnchor(null);
    setSelectedBrandId(null);
  };

  const handleDeleteBrand = async (id = '') => {
    notification({ message: 'Delete has not been implemented yet', severity: 'error' });
  };


  const renderBrandCards = () => {

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {map(tenants, (brand, index) => {
          return (
            <div key={brand.id}>
              <CardBrand
                key={`${get(brand, 'name')}-${index}`}
                brand={brand}
                handleOpenPopover={handleOpenPopover}
                fetchBrands={getTenants}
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
        <Box className="mb-4">
          <TabsPage align="left" tabs={locationTabs.map((item) => {
            return {
              ...item,
              label: item.translationKey ? t(item.translationKey) : item.label,
              disabled: !canView(item.module, item.viewName),
            }
          })} />
        </Box>
        {renderBrandCards()}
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
            Are you sure you want to delete this brand?
          </Typography>
          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              color="error"
              onClick={() => handleDeleteBrand(selectedBrandId)}
            >
              Delete
            </Button>
            <Button variant="outlined" onClick={handleClosePopover}>
              Cancel
            </Button>
          </Stack>
        </Box>
      </Popover>
      {canCreate && <Zoom timeout={500} unmountOnExit in={true}>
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
          onClick={() =>
            notification({ message: 'Create has not been implemented yet', severity: 'error' })
          }
          aria-label="add"
        >
          <AddIcon sx={{ color: '#fff' }} />
        </Fab>
      </Zoom>}

    </Container>
  );
};

export default Brands;
