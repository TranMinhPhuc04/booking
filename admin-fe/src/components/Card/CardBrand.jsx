// components/LocationCard.jsx
import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Avatar,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { get } from 'lodash';
import { IOSSwitch } from '../../themes/styled/SwitchIosStyled';
import tenantServices from '../../services/Tenant.services';
import { usePermissions } from '../../context/PermissionContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const CardBrand = ({ brand }) => {
  const { t } = useTranslation('global');
  const { canManage } = usePermissions()
  const canEnable = canManage('brands', 'enable');
  const navigate = useNavigate();
  const locations = get(brand, 'locations', []);
  const locationCount = locations.length;
  const handleUpateBrand = async () => {
    const res = await tenantServices.handleUpdateTenant({
      ...brand,
      status: get(brand, 'status') === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
    });
  };

  return (
    <Card
      sx={{
        boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)',
        borderRadius: '8px',
        height: '100%',
        cursor: 'pointer',
        transition: 'transform 0.2s ease-in-out',
      }}
      onClick={() => {
        navigate(`/tools/brands/${brand.tenant_id}`)
      }}
    >
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              src={get(brand, 'logo', '')}
              alt={get(brand, 'name', '')}
              sx={{ width: 48, height: 48 }}
            />
            <Box>
              <Typography variant="h6" component="div" sx={{ mb: 1 }}>
                {get(brand, 'name', '')}
              </Typography>
              {/* <Typography variant="body2" color="text.secondary">
                {get(brand, 'description', '')}
              </Typography> */}
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {canEnable && <IOSSwitch
              checked={get(brand, 'status') === 'ACTIVE'}
              onClick={e => {
                e.stopPropagation();
              }}
              onChange={() => {
                handleUpateBrand();
              }}
            />}
          </Box>
        </Box>

        <Accordion
          sx={{
            mt: 2,
            boxShadow: 'none',
            '&:before': { display: 'none' },
            backgroundColor: 'transparent',
          }}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            sx={{
              minHeight: '40px',
              '& .MuiAccordionSummary-content': {
                margin: '8px 0',
              },
            }}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <Typography>{t('brand.card.locations', { count: locationCount })}</Typography>
          </AccordionSummary>
          <AccordionDetails
            sx={{ p: 0 }}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <List disablePadding>
              {locations.map((location, index) => (
                <ListItem
                  key={location.id}
                  sx={{
                    py: 0.5,
                    px: 1,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <LocationOnIcon color="primary" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={location.name}
                    secondary={`${get(location, 'address.street', '')}, ${get(
                      location,
                      'address.city',
                      ''
                    )}`}
                  />
                </ListItem>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>
      </CardContent>
    </Card>
  );
};

export default CardBrand;
