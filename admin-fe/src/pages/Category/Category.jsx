import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../hooks';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Grid2 as Grid,
  Stack,
  Chip,
  MenuItem,
  Zoom,
  Fab,
  IconButton,
  Menu,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { get, filter, includes, map, toLower } from 'lodash';
import CardServiceGroup from '../../components/Card/CardServiceGroup';
import { Filter } from 'feather-icons-react';
import { usePermissions } from '../../context/PermissionContext';
import InputSearch from '../../components/Input/InputSearch';

export default function Category({ services, listCategory, getAllCategory }) {
  const { t } = useTranslation('global');
  useTitle(t('serviceGroup.title'));
  //ref component
  const [search, setSearch] = useState('');
  const { canManage } = usePermissions();
  const [filters, setFilters] = useState({ tag: 'all', visibility: 'all' });
  const [anchorElTag, setAnchorElTag] = useState(null);

  const tagOptions = [
    { value: 'all', label: t('serviceGroup.filters.tag.all') },
    { value: 'Others', label: t('serviceGroup.filters.tag.others') },
    { value: 'Popular', label: t('serviceGroup.filters.tag.popular') },
  ];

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

  const handleVisibilityChange = value => {
    setFilters(prev => ({ ...prev, visibility: value }));
    // Gọi API với param visibility
    const params = value === 'all' ? {} : { visibility: value };
    getAllCategory(params);
  };

  const filteredServicesGroups = filter(listCategory, category => {
    // Search logic
    const matchSearch = includes(toLower(get(category, 'name', '')), toLower(search));

    // Filter by tag
    const matchTag = filters.tag === 'all' || includes(get(category, 'tag', []), filters.tag);

    // Filter by visibility (client-side fallback)
    const matchVisibility =
      filters.visibility === 'all' || get(category, 'visibility') === filters.visibility;

    return matchSearch && matchTag && matchVisibility;
  });

  const renderServicesGroupsCard = () =>
    map(filteredServicesGroups, service => (
      <Grid
        size={{ xs: 12, sm: 6, md: 4 }}
        key={`${get(service, 'name')}-${get(service, 'id')}`}
        sx={{ display: 'flex' }}
      >
        <CardServiceGroup
          service={service}
          subServices={services[get(service, 'id')]}
          getAllCategory={getAllCategory}
        />
      </Grid>
    ));

  const navigate = useNavigate();

  const handleSearchChange = (debouncedValue) => {
    setSearch(debouncedValue);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box display="flex" gap={2} mb={4} alignItems="center">
        <InputSearch
          value={search}
          onChange={handleSearchChange}
          placeholder={t('serviceGroup.searchPlaceholder')}
          debounceTime={300}
        />
        {/* Visibility Filter - Chips */}
        <Stack direction="row" spacing={1}>
          <Chip
            label={t('serviceGroup.filters.visibility.public')}
            onClick={() => handleVisibilityChange('public')}
            color={filters.visibility === 'public' ? 'primary' : 'default'}
            variant={filters.visibility === 'public' ? 'filled' : 'outlined'}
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
            label={t('serviceGroup.filters.visibility.private')}
            onClick={() => handleVisibilityChange('private')}
            color={filters.visibility === 'private' ? 'primary' : 'default'}
            variant={filters.visibility === 'private' ? 'filled' : 'outlined'}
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
          {filters.visibility !== 'all' && (
            <Chip
              label={t('serviceGroup.filters.visibility.clear')}
              onClick={() => handleVisibilityChange('all')}
              onDelete={() => handleVisibilityChange('all')}
              sx={{ borderRadius: '16px' }}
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
          <Filter size={24} />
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
      </Box>

      <Grid container spacing={3}>
        {renderServicesGroupsCard()}
      </Grid>

      {canManage('service_groups', 'create') && (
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
            onClick={() => navigate('/tools/services-group/create-services-group')}
            aria-label="add"
          >
            <AddIcon sx={{ color: '#fff' }} />
          </Fab>
        </Zoom>
      )}
    </Box>
  );
}
