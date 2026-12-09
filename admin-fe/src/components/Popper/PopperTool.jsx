import React, { useMemo } from 'react';
import {
  Box,
  ClickAwayListener,
  Grow,
  MenuItem,
  MenuList,
  Paper,
  Popper,
  Typography,
} from '@mui/material';
import { NavLink } from 'react-router-dom';

import locationIcon from '../../assets/svg/tools/location-icon.svg';
import serviceIcon from '../../assets/svg/tools/service-icon.svg';
import therapistIcon from '../../assets/svg/tools/therapist-icon.svg';
import rosterIcon from '../../assets/svg/tools/roster-icon.svg';
import revenueIcon from '../../assets/svg/tools/revenue-icon.svg';
import transactionIcon from '../../assets/svg/tools/transaction-icon.svg';
import paymentIcon from '../../assets/svg/tools/payment-icon.svg';
import roleAccessIcon from '../../assets/svg/tools/role-access-icon.svg';
import saleTeamIcon from '../../assets/svg/tools/sale-team-icon.svg';
import chatToolIcon from '../../assets/svg/tools/chat-tool-icon.svg';
import customerIcon from '../../assets/svg/tools/customer-icon.svg';
import loyaltyIcon from '../../assets/svg/tools/loyalty-icon.svg';
import consentFormIcon from '../../assets/svg/tools/consent-form-icon.svg';
import messageTemplateIcon from '../../assets/svg/tools/message-template-icon.svg';
import promotionIcon from '../../assets/svg/tools/promotion-icon.svg';
import brandIcon from '../../assets/svg/tools/brand-icon.svg';
import ptIcon from '../../assets/svg/tools/p&t-icon.svg';
import { toolMenu } from '../../constants/tool';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '../../context/PermissionContext';

export const toolsMenuColumns = [
  {
    sections: [
      {
        title: 'header.menu-tools.storeAndService.title',
        items: [
          {
            slug: 'location',
            label: 'header.menu-tools.storeAndService.businessSetup.label',
            description: 'header.menu-tools.storeAndService.businessSetup.description',
          },
          {
            slug: 'services',
            label: 'header.menu-tools.storeAndService.services.label',
            description: 'header.menu-tools.storeAndService.services.description',
          },
          {
            slug: 'therapist',
            label: 'header.menu-tools.storeAndService.therapist.label',
            description: 'header.menu-tools.storeAndService.therapist.description',
          },
          {
            slug: 'roster',
            label: 'header.menu-tools.storeAndService.roster.label',
            description: 'header.menu-tools.storeAndService.roster.description',
          },
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'header.menu-tools.revenueAndTransaction.title',
        items: [
          {
            slug: 'revenue',
            label: 'header.menu-tools.revenueAndTransaction.revenue.label',
            description: 'header.menu-tools.revenueAndTransaction.revenue.description',
          },
          {
            slug: 'transaction',
            label: 'header.menu-tools.revenueAndTransaction.transaction.label',
            description: 'header.menu-tools.revenueAndTransaction.transaction.description',
          },
          {
            slug: 'payment',
            label: 'header.menu-tools.revenueAndTransaction.payment.label',
            description: 'header.menu-tools.revenueAndTransaction.payment.description',
          },
        ],
      },
      {
        title: 'header.menu-tools.staffAndAccessControl.title',
        items: [
          {
            slug: 'role access',
            label: 'header.menu-tools.staffAndAccessControl.roleAccess.label',
            description: 'header.menu-tools.staffAndAccessControl.roleAccess.description',
          },
          {
            slug: 'sale teams',
            label: 'header.menu-tools.staffAndAccessControl.salesTeams.label',
            description: 'header.menu-tools.staffAndAccessControl.salesTeams.description',
          },
          {
            slug: 'chat tools',
            label: 'header.menu-tools.staffAndAccessControl.chatTools.label',
            description: 'header.menu-tools.staffAndAccessControl.chatTools.description',
          },
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'header.menu-tools.customerAndRelationship.title',
        items: [
          {
            slug: 'customer',
            label: 'header.menu-tools.customerAndRelationship.customer.label',
            description: 'header.menu-tools.customerAndRelationship.customer.description',
          },
          {
            slug: 'loyalty',
            label: 'header.menu-tools.customerAndRelationship.loyalty.label',
            description: 'header.menu-tools.customerAndRelationship.loyalty.description',
          },
          {
            slug: 'consent form',
            label: 'header.menu-tools.customerAndRelationship.consentForm.label',
            description: 'header.menu-tools.customerAndRelationship.consentForm.description',
          },
          {
            slug: 'instructions',
            label: 'header.menu-tools.customerAndRelationship.instructions.label',
            description: 'header.menu-tools.customerAndRelationship.instructions.description',
          },
          {
            slug: 'message template',
            label: 'header.menu-tools.customerAndRelationship.messageTemplate.label',
            description: 'header.menu-tools.customerAndRelationship.messageTemplate.description',
          },
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'header.menu-tools.marketingAndCommunication.title',
        items: [
          {
            slug: 'promotion',
            label: 'header.menu-tools.marketingAndCommunication.promotion.label',
            description: 'header.menu-tools.marketingAndCommunication.promotion.description',
          },
          {
            slug: 'brand',
            label: 'header.menu-tools.marketingAndCommunication.brand.label',
            description: 'header.menu-tools.marketingAndCommunication.brand.description',
          },
        ],
      },
      {
        title: 'header.menu-tools.legalAndPolicy.title',
        items: [
          {
            slug: 'privacy and term',
            label: 'header.menu-tools.legalAndPolicy.privacyAndTerms.label',
            description: 'header.menu-tools.legalAndPolicy.privacyAndTerms.description',
          },
        ],
      },
    ],
  },
];

export const toolIconMap = {
  location: locationIcon,
  services: serviceIcon,
  therapist: therapistIcon,
  therapists: therapistIcon,
  roster: rosterIcon,
  revenue: revenueIcon,
  transaction: transactionIcon,
  payment: paymentIcon,
  'role access': roleAccessIcon,
  'sale teams': saleTeamIcon,
  'chat tools': chatToolIcon,
  customer: customerIcon,
  loyalty: loyaltyIcon,
  'consent form': consentFormIcon,
  instructions: consentFormIcon,
  'message template': messageTemplateIcon,
  promotion: promotionIcon,
  brand: brandIcon,
  'privacy and term': ptIcon,
};

export const getTranslatedToolsMenuColumns = t =>
  toolsMenuColumns.map(col => ({
    sections: col.sections.map(section => ({
      title: t(section.title),
      items: section.items.map(item => ({
        slug: item.slug,
        label: t(item.label),
        description: t(item.description),
      })),
    })),
  }));

const PopperTool = ({ open, anchorEl, onClose, triggerRef }) => {
  const { hasPermission } = usePermissions();
  const { t } = useTranslation('global');
  // Build map from toolMenu for path/permission/isActive
  const normalize = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/&/g, 'and');
  const alias = {
    therapist: 'therapists',
    'privacy and terms': 'privacy & term',
    'message template': 'msg template',
  };
  const nameKey = label => {
    const n = normalize(label);
    return alias[n] || n;
  };const toolMenuItems = toolMenu();

  const toolConfigMap = toolMenuItems.reduce((acc, t) => {
    acc[nameKey(t.name)] = { path: t.path, permissionKey: t.permissionKey, isActive: t.isActive };
    return acc;
  }, {});
  const translatedColumns = useMemo(() => getTranslatedToolsMenuColumns(t), [t]);

  return (
    <Popper
      open={open && Boolean(anchorEl)}
      anchorEl={anchorEl}
      placement="bottom"
      transition
      disablePortal={false}
      modifiers={[{ name: 'offset', options: { offset: [0, 8] } }]}
      sx={{ zIndex: theme => theme.zIndex.appBar + 1 }}
    >
      {({ TransitionProps }) => (
        <ClickAwayListener
          onClickAway={event => {
            if (triggerRef?.current && triggerRef.current.contains(event.target)) return;
            onClose?.();
          }}
        >
          <Box>
            <Grow {...TransitionProps} style={{ transformOrigin: 'center top' }}>
              <Paper
                elevation={2}
                sx={{
                  mt: 1,
                  borderRadius: 2,
                  width: 1216,
                  p: 2,
                }}
              >
                <Box sx={{ display: 'flex', gap: 2, maxWidth: '100%' }}>
                  {translatedColumns.map((col, idx) => (
                    <Box
                      key={`col-${idx}`}
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        flexWrap: 'wrap',
                        gap: 3,
                        flex: 1,
                      }}
                    >
                      {col.sections.map(section => (
                        <Box
                          key={section.title}
                          sx={{ display: 'flex', flexDirection: 'column', gap: 1, width: '100%' }}
                        >
                          <Typography
                            sx={{
                              fontSize: 12,
                              fontWeight: 600,
                              color: '#EF6820',
                              textTransform: 'none',
                            }}
                          >
                            {section.title}
                          </Typography>
                          <MenuList dense>
                            {section.items.map(item => {
                              const key = nameKey(item.slug);
                              const cfg = toolConfigMap[key] || {
                                path: '#',
                                permissionKey: true,
                                isActive: false,
                              };
                              
                              const disabled = !cfg.isActive;
                              const iconSrc = toolIconMap[item.slug] || toolIconMap[key];
                              return (
                                <MenuItem
                                  key={`${section.title}-${item.slug}`}
                                  disabled={disabled}
                                  component={disabled ? 'div' : NavLink}
                                  to={disabled ? undefined : cfg.path}
                                  sx={{
                                    alignItems: 'flex-start',
                                    py: 1,
                                    px: 1,
                                    gap: 1.5,
                                    textDecoration: 'none',
                                    color: 'inherit',
                                    opacity: disabled ? 0.6 : 1,
                                    cursor: disabled ? 'not-allowed' : 'pointer',
                                    width: '100%',
                                  }}
                                  onClick={e => {
                                    if (disabled) {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      return;
                                    }
                                    onClose?.();
                                  }}
                                  data-path={cfg.path}
                                  data-permission-key={String(cfg.permissionKey)}
                                >
                                  {iconSrc && (
                                    <Box
                                      component="img"
                                      src={iconSrc}
                                      alt={item.label}
                                      sx={{ width: 20, height: 20, mt: '2px', flexShrink: 0 }}
                                    />
                                  )}
                                  <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                                    <Typography
                                      sx={{
                                        fontSize: 16,
                                        fontWeight: 600,
                                        color: 'text.primary',
                                        lineHeight: '24px',
                                      }}
                                    >
                                      {item.label}
                                    </Typography>
                                    <Typography
                                      sx={{
                                        fontSize: 14,
                                        color: 'text.secondary',
                                        lineHeight: '20px',
                                        whiteSpace: 'normal',
                                        overflowWrap: 'break-word',
                                      }}
                                    >
                                      {item.description}
                                    </Typography>
                                  </Box>
                                </MenuItem>
                              );
                            })}
                          </MenuList>
                        </Box>
                      ))}
                    </Box>
                  ))}
                </Box>
              </Paper>
            </Grow>
          </Box>
        </ClickAwayListener>
      )}
    </Popper>
  );
};

export default PopperTool;
