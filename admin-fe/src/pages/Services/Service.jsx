import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../hooks';
import {
  Box,
  Button,
  MenuItem,
  Typography,
  Stack,
  Chip,
  Zoom,
  Fab,
  Menu,
  IconButton,
} from '@mui/material';
import Category from '../Category/Category';
import AddIcon from '@mui/icons-material/Add';
import Grid from '@mui/material/Grid2';
import { filter, get, includes, isEmpty, map, toLower, keyBy, groupBy } from 'lodash';
import { CategoryServices, Services } from '../../services';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import TabsPage from '../../components/Tabs/TabsPage';
import { servicesTabs } from '../../constants/tabItem';
import { useLocation } from 'react-router-dom';
import Container from '../../components/Container/Container';
import CardService from '../../components/Card/CardService';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import InputSearch from '../../components/Input/InputSearch';
import { Filter } from 'feather-icons-react';
import { usePermissions } from '../../context/PermissionContext';
import { useTranslation } from 'react-i18next';

const ServicesManagement = () => {
  const { t } = useTranslation('global');
  useTitle(t('service.title'));
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { canManage, canView } = usePermissions();
  const [services, setServices] = useState([]);
  const [listCategory, setListCategory] = useState([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    tag: 'all',
    serviceGroup: 'all',
    serviceType: 'all',
  });

  const [anchorElTag, setAnchorElTag] = useState(null);
  const [anchorElGroup, setAnchorElGroup] = useState(null);
  const [anchorElServiceType, setAnchorElServiceType] = useState(null);

  const tagOptions = [
    { value: 'all', label: t('service.filters.tag.all') },
    { value: 'Popular', label: t('service.filters.tag.popular') },
    { value: 'Discount', label: t('service.filters.tag.discount') },
    { value: 'Hot', label: t('service.filters.tag.hot') },
    { value: 'New', label: t('service.filters.tag.new') },
    { value: 'private', label: t('service.filters.tag.private') },
    { value: 'public', label: t('service.filters.tag.public') },
  ];

  const serviceTypeOptions = [
    { value: 'all', label: t('service.filters.serviceType.all') },
    { value: 'treatment', label: t('service.filters.serviceType.treatment') },
    { value: 'touch-up', label: t('service.filters.serviceType.touchUp') },
  ];

  useEffect(() => {
    handleGetAllServices();
    getAllCategory();
  }, []);

  const handleOpenTagMenu = event => {
    setAnchorElTag(event.currentTarget);
  };

  const handleCloseTagMenu = () => {
    setAnchorElTag(null);
  };

  const handleTagChange = value => {
    setFilters(prev => ({ ...prev, tag: value }));
    handleCloseTagMenu();
  };


  // Handle service group menu
  const handleOpenGroupMenu = event => {
    setAnchorElGroup(event.currentTarget);
  };

  const handleCloseGroupMenu = () => {
    setAnchorElGroup(null);
  };

  const handleGroupChange = value => {
    setFilters(prev => ({ ...prev, serviceGroup: value }));
    handleCloseGroupMenu();
  };

  // Handle service type menu
  const handleOpenServiceTypeMenu = event => {
    setAnchorElServiceType(event.currentTarget);
  };

  const handleCloseServiceTypeMenu = () => {
    setAnchorElServiceType(null);
  };

  const handleServiceTypeChange = value => {
    setFilters(prev => ({ ...prev, serviceType: value }));
    handleCloseServiceTypeMenu();
  };

  const renderButtonAdd = () => {
    return (
      canManage('services', 'create') && (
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
            onClick={() => navigate(pathRoutes.staticRoutes.createServices.path)}
            aria-label="add"
          >
            <AddIcon sx={{ color: '#fff' }} />
          </Fab>
        </Zoom>
      )
    );
  };
  const renderContent = () => {
    switch (pathname) {
      case '/tools/services':
        return (
          <>
            <Box sx={{ mb: 3, display: 'flex', gap: 2, alignItems: 'center' }}>
              <InputSearch
                placeholder={t('service.searchPlaceholder')}
                value={search}
                onChange={setSearch}
                debounceTime={300}
              />
              {/* Tag Filter */}
              <Stack direction="row" spacing={1}>
                <Chip
                  label={t('service.filters.tag.public')}
                  onClick={() => handleTagChange('public')}
                  color={filters.tag === 'public' ? 'primary' : 'default'}
                  variant={filters.tag === 'public' ? 'filled' : 'outlined'}
                  sx={{
                    borderRadius: '16px',
                    '&.MuiChip-colorPrimary': {
                      backgroundColor: '#F36F40',
                      '&:hover': {
                        backgroundColor: '#e55a2b',
                      },
                    },
                  }}
                />
                <Chip
                  label={t('service.filters.tag.private')}
                  onClick={() => handleTagChange('private')}
                  color={filters.tag === 'private' ? 'primary' : 'default'}
                  variant={filters.tag === 'private' ? 'filled' : 'outlined'}
                  sx={{
                    borderRadius: '16px',
                    '&.MuiChip-colorPrimary': {
                      backgroundColor: '#F36F40',
                      '&:hover': {
                        backgroundColor: '#e55a2b',
                      },
                    },
                  }}
                />
                {filters.tag !== 'all' && (
                  <Chip
                    label={t('service.filters.tag.clear')}
                    onClick={() => handleTagChange('all')}
                    onDelete={() => handleTagChange('all')}
                    sx={{
                      borderRadius: '16px',
                    }}
                  />
                )}
              </Stack>
              <IconButton
                onClick={handleOpenTagMenu}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  height: '48px',
                  width: '48px',
                  borderRadius: 2,
                  '&:hover': {
                    backgroundColor: 'action.hover',
                  },
                }}
              >
                <LocalOfferIcon />
              </IconButton>
              <Menu
                anchorEl={anchorElTag}
                open={Boolean(anchorElTag)}
                onClose={handleCloseTagMenu}
                PaperProps={{
                  sx: {
                    mt: 1,
                    minWidth: 150,
                    '& .MuiMenuItem-root': {
                      px: 2,
                      py: 1,
                    },
                  },
                }}
              >
                {tagOptions.map(option => (
                  <MenuItem
                    key={option.value}
                    onClick={() => handleTagChange(option.value)}
                    selected={filters.tag === option.value}
                  >
                    {option.label}
                  </MenuItem>
                ))}
              </Menu>

              {/* Service Group Filter */}
              <IconButton
                onClick={handleOpenGroupMenu}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  height: '48px',
                  width: '48px',
                  borderRadius: 2,
                  '&:hover': {
                    backgroundColor: 'action.hover',
                  },
                }}
              >
                <Filter size={24} />
              </IconButton>
              <Menu
                anchorEl={anchorElGroup}
                open={Boolean(anchorElGroup)}
                onClose={handleCloseGroupMenu}
                PaperProps={{
                  sx: {
                    mt: 1,
                    minWidth: 150,
                    '& .MuiMenuItem-root': {
                      px: 2,
                      py: 1,
                    },
                  },
                }}
              >
                <MenuItem
                  onClick={() => handleGroupChange('all')}
                  selected={filters.serviceGroup === 'all'}
                >
                  {t('service.filters.group.all')}
                </MenuItem>
                {map(listCategory, category => (
                  <MenuItem
                    key={category.id}
                    onClick={() => handleGroupChange(category.id)}
                    selected={filters.serviceGroup === category.id}
                  >
                    {category.name}
                  </MenuItem>
                ))}
              </Menu>

              {/* Service Type Filter */}
              <Button
                variant="outlined"
                onClick={handleOpenServiceTypeMenu}
                sx={{
                  border: '1px solid',
                  borderColor: '#F36F40',
                  height: '48px',
                  borderRadius: 2,
                  textTransform: 'none',
                  px: 2,
                  color: '#F36F40',
                  '&:hover': {
                    backgroundColor: '#F36F40',
                    color: '#fff',
                    '& .MuiTypography-root': {
                      color: '#fff',
                    },
                  },
                }}
              >
                <Typography variant="body2" sx={{ mr: 1, color: '#F36F40' }}>
                  {t('service.filters.serviceType.label')}
                </Typography>
                <Typography variant="body2" fontWeight="bold" sx={{ color: '#F36F40' }}>
                  {serviceTypeOptions.find(option => option.value === filters.serviceType)?.label ||
                    t('service.filters.serviceType.all')}
                </Typography>
              </Button>
              <Menu
                anchorEl={anchorElServiceType}
                open={Boolean(anchorElServiceType)}
                onClose={handleCloseServiceTypeMenu}
                PaperProps={{
                  sx: {
                    mt: 1,
                    minWidth: 150,
                    '& .MuiMenuItem-root': {
                      px: 2,
                      py: 1,
                    },
                  },
                }}
              >
                {serviceTypeOptions.map(option => (
                  <MenuItem
                    key={option.value}
                    onClick={() => handleServiceTypeChange(option.value)}
                    selected={filters.serviceType === option.value}
                  >
                    {option.label}
                  </MenuItem>
                ))}
              </Menu>
            </Box>
            <Grid container spacing={2}>
              {renderServicesCard()}
            </Grid>
            {renderButtonAdd()}
          </>
        );
      case '/tools/services-group':
        return (
          <Category
            services={groupBy(services, 'service_group_id')}
            listCategory={listCategory}
            getAllCategory={getAllCategory}
          />
        );
      default:
        return null;
    }
  };

  const handleGetAllServices = async () => {
    try {
      const response = await Services.getAllServices();
      if (isEmpty(response)) {
        setServices([]);
        return;
      }
      setServices(response);
    } catch (error) {
      console.log(error);
    }
  };

  const getAllCategory = async (params = {}) => {
    try {
      const response = await CategoryServices.getListCategory(params);
      if (isEmpty(response)) {
        setListCategory(keyBy(response, 'id'));
        return;
      }
      setListCategory(keyBy(response, 'id'));
    } catch (error) {
      console.log(error);
    }
  };

  const filteredServices = filter(services, service => {
    // Search logic
    const matchSearch = includes(toLower(get(service, 'name', '')), toLower(search));

    // Filter by status
    const matchStatus = !filters.status || get(service, 'status') === filters.status;

    // Filter by tag
    const matchTag =
      filters.tag === 'all' ||
      (filters.tag === 'private'
        ? get(service, 'visibility') === 'private'
        : filters.tag === 'public'
          ? get(service, 'visibility') === 'public'
          : includes(get(service, 'tag', []), filters.tag));

    // Filter by service group
    const matchGroup =
      filters.serviceGroup === 'all' || get(service, 'service_group_id') === filters.serviceGroup;

    // Filter by service type
    const matchServiceType =
      filters.serviceType === 'all' || get(service, 'service_type') === filters.serviceType;

    return matchSearch && matchStatus && matchTag && matchGroup && matchServiceType;
  });

  const renderServicesCard = () => {
    if (isEmpty(filteredServices)) {
      return (
        <Box
          sx={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            py: 8,
            gap: 2,
          }}
        >
          <Typography variant="h6" color="text.secondary">
            {t('service.empty.title')}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {t('service.empty.hint')}
          </Typography>
        </Box>
      );
    }

    return map(filteredServices, service => {
      return (
        <Grid
          size={{ xs: 12, sm: 6, md: 4 }}
          key={`${get(service, 'name')}-${get(service, 'id')}`}
          sx={{ display: 'flex' }}
        >
          <CardService
            service={service}
            serviceCategory={listCategory[get(service, 'service_group_id', '')]}
            handleGetAllServices={handleGetAllServices}
          />
        </Grid>
      );
    });
  };

  return (
    <Container maxWidth="1200px !important">
      <Box className="mb-4">
        <TabsPage
          tabs={servicesTabs.map((item, index) => {
            return {
              ...item,
              label: item.translationKey ? t(item.translationKey) : item.label,
              disabled: !canView(item.module, item.viewName),
            }
          })}
          align="center"
        />
      </Box>
      {renderContent()}
    </Container>
  );
};

export default ServicesManagement;
