import React, { useMemo, useState } from 'react';
import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  Typography,
  Menu,
  MenuItem,
} from '@mui/material';
import IconButton from '@mui/material/IconButton';
import AccessAlarmIcon from '@mui/icons-material/AccessAlarm';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { useNavigate } from 'react-router-dom';
import Profile from '../Header/Content/Profile';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ListItemIcon from '@mui/material/ListItemIcon';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useSelector, useDispatch } from 'react-redux';

import { toolMenu } from '../../constants/tool';
import { pathRoutes } from '../../constants/breadcrumbPaths';

import { toolIconMap, getTranslatedToolsMenuColumns } from '../../components/Popper/PopperTool';

import userSvg from '../../assets/svg/menu-header/user.svg';
import workSpaceSvg from '../../assets/svg/menu-header/work-space.svg';
import helpSupportSvg from '../../assets/svg/menu-header/help-support.svg';
import settingSvg from '../../assets/svg/menu-header/setting.svg';
import gbSvg from '../../assets/svg/menu-header/GB.svg';
import vnSvg from '../../assets/svg/menu-header/VN.svg';
import { handleLogout } from '../../helpers';
import { logout as logoutAction } from '../../store/reducers/user.reducer';
import { clearTenant, setCheckIsRoleTherapist } from '../../store/reducers/tenant.reducer';
import { useTranslation } from 'react-i18next';
import CheckIcon from '@mui/icons-material/Check';


const normalize = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/&/g, 'and');
const alias = {
  therapist: 'therapists',
  'message template': 'msg template',
  'privacy and terms': 'privacy and term',
};
const nameKey = label => alias[normalize(label)] || normalize(label);

export default function HamburgerMenu({ open, onClose, offsetTop = 64 }) {
  const { t, i18n } = useTranslation('global');
  const [openTools, setOpenTools] = useState(true);
  const [footerMenuEl, setFooterMenuEl] = useState(null);
  const [langMenuAnchor, setLangMenuAnchor] = useState(null);
  const navigate = useNavigate();
  const [view, setView] = useState('main'); // 'main' | 'account'
  const { userProfile } = useSelector(state => state.UserReducer) || {};
  const dispatch = useDispatch();
  const displayName = userProfile?.name || 'User';
  const displayRole = userProfile?.role || 'No Role';
  const getInitials = fullName => {
    if (!fullName || typeof fullName !== 'string') return 'US';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    const first = parts[0][0] || '';
    const last = parts[parts.length - 1][0] || '';
    return `${first}${last}`.toUpperCase();
  };

  // Build quick lookup from toolMenu for paths/active
  const toolLookup = toolMenu().reduce((acc, t) => {
    console.log(t)
    acc[nameKey(t.name)] = { path: t.path, isActive: !!t.isActive };
    return acc;
  }, {});

  // Build sections for mobile from shared columns structure
  const translatedColumns = useMemo(() => getTranslatedToolsMenuColumns(t), [t]);
  const toolsSections = useMemo(
    () => translatedColumns.flatMap(col => col.sections || []),
    [translatedColumns],
  );

  const normalizedLang = (i18n.language || '').toLowerCase().startsWith('vi') ? 'vi' : 'en';
  const languageOptions = [
    { code: 'en', label: 'English', icon: gbSvg },
    { code: 'vi', label: 'Tiếng Việt', icon: vnSvg },
  ];
  const languageLabel =
    languageOptions.find(opt => opt.code === normalizedLang)?.label ||
    (normalizedLang === 'vi' ? 'Tiếng Việt' : 'English');

  const handleOpenLangMenu = event => setLangMenuAnchor(event.currentTarget);
  const handleCloseLangMenu = () => setLangMenuAnchor(null);
  const handleChangeLanguage = code => {
    const target = code || 'en';
    i18n.changeLanguage(target);
    try {
      localStorage.setItem('i18nextLng', target);
    } catch (_) {
      /* ignore */
    }
    handleCloseLangMenu();
  };

  const topLinks = [
    { label: t('header.nav.calendar'), to: '/calendar' },
    { label: t('header.nav.booking-id'), to: pathRoutes.staticRoutes.bookingIdList.path },
  ];

  const renderSection = section => (
    <Box key={section.title} sx={{ px: 2, py: 1 }}>
      <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#EF6820', mb: 0.5 }}>
        {section.title}
      </Typography>
      <List disablePadding>
        {section.items.map(item => {
          console.log(item)
          const slug = item?.slug || '';
          const key = nameKey(slug);
          const cfg = toolLookup[key] || { path: '#', isActive: false };
          const disabled = !cfg.isActive;
          const iconSrc = toolIconMap[slug] || toolIconMap[key];
          return (
            <ListItemButton
              key={slug}
              onClick={e => {
                if (disabled) {
                  e.preventDefault();
                  e.stopPropagation();
                  return;
                }
                onClose?.();
                // navigate after closing to avoid race conditions
                setTimeout(() => navigate(cfg.path), 0);
              }}
              sx={{
                borderRadius: 1,
                py: 1.25,
                gap: 1,
                opacity: disabled ? 0.6 : 1,
                cursor: disabled ? 'not-allowed' : 'pointer',
              }}
            >
              {iconSrc ? (
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <Box component="img" src={iconSrc} alt={item.label} sx={{ width: 20, height: 20 }} />
                </ListItemIcon>
              ) : null}
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ sx: { fontSize: 18, fontWeight: 600, color: '#1F2026' } }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={() => {
        setView('main');
        onClose?.();
      }}
      sx={{
        zIndex: theme => (view === 'account' ? theme.zIndex.appBar + 1 : theme.zIndex.appBar - 1),
      }}
      PaperProps={{
        sx: {
          width: '100vw',
          maxWidth: 480,
          borderRadius: 0,
          top: view === 'account' ? 0 : `${offsetTop}px`,
          height: view === 'account' ? '100%' : `calc(100% - ${offsetTop}px)`,
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Scrollable content */}
      {view === 'main' ? (
        <>
          <Box sx={{ flex: 1, overflowY: 'auto' }}>
            <List sx={{ px: 1 }}>
              {topLinks.map(it => (
                <ListItemButton
                  key={it.label}
                  onClick={() => {
                    onClose?.();
                    setTimeout(() => navigate(it.to), 0);
                  }}
                  sx={{ borderRadius: 1, py: 1.25 }}
                >
                  <ListItemText
                    primary={it.label}
                    primaryTypographyProps={{ sx: { fontSize: 20, fontWeight: 700 } }}
                  />
                </ListItemButton>
              ))}

              {/* Tools toggle */}
              <ListItemButton
                onClick={() => setOpenTools(v => !v)}
                sx={{ borderRadius: 1, py: 1.25 }}
              >
                <ListItemText
                  primary={t('header.nav.tools')}
                  primaryTypographyProps={{ sx: { fontSize: 20, fontWeight: 700 } }}
                />
                {openTools ? <ExpandLess /> : <ExpandMore />}
              </ListItemButton>
            </List>

            <Collapse in={openTools} timeout="auto" unmountOnExit>
              {toolsSections.map(renderSection)}
            </Collapse>
          </Box>

          {/* Footer profile */}
          <Box
            sx={{
              px: 2,
              py: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
            onClick={() => setView('account')}
          >
            <Box sx={{ mr: 1 }}>
              <Box sx={{ pointerEvents: 'none' }}>
                <Profile />
              </Box>
            </Box>
            <IconButton
              size="small"
              aria-label="more options"
              sx={{ color: 'text.secondary' }}
              onClick={e => {
                e.stopPropagation();
                setFooterMenuEl(e.currentTarget);
              }}
            >
              <MoreVertIcon />
            </IconButton>
          </Box>
        </>
      ) : (
        // Account view
        <Box sx={{ display: 'flex', flex: 1, flexDirection: 'column' }}>
          <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton aria-label="back" onClick={() => setView('main')}>
              <ArrowBackIosNewIcon fontSize="small" />
            </IconButton>
          </Box>
          <Box sx={{ px: 2, py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ position: 'relative', width: 56, height: 56 }}>
                <Box
                  aria-hidden
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    bgcolor: '#FEFAF5',
                    border: '0.75px solid #F9DBAF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    userSelect: 'none',
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      fontFamily: 'Inter',
                      fontSize: 18,
                      lineHeight: '24px',
                      fontWeight: 600,
                      color: '#EF6820',
                    }}
                  >
                    {getInitials(displayName)}
                  </Box>
                </Box>
                <Box
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    right: 0,
                    bottom: 0,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: '#079455',
                    border: '1.5px solid #FFFFFF',
                  }}
                />
              </Box>
              <Box>
                <Typography
                  sx={{
                    fontFamily: 'Inter',
                    fontSize: 18,
                    lineHeight: '24px',
                    fontWeight: 600,
                    color: '#181D27',
                  }}
                >
                  {displayName}
                </Typography>
                <Typography
                  sx={{ fontFamily: 'Inter', fontSize: 16, lineHeight: '22px', color: '#535862' }}
                >
                  {displayRole}
                </Typography>
              </Box>
            </Box>
          </Box>
          <Divider />
          <Box sx={{ flex: 1, overflowY: 'auto' }}>
            <List>
              <ListItemButton
                onClick={() => {
                  onClose?.();
                  navigate('/profile');
                }}
              >
                <ListItemIcon sx={{ minWidth: 'max-content', mr: 1.5 }}>
                  <Box component="img" src={userSvg} alt="user" sx={{ width: 20, height: 20 }} />
                </ListItemIcon>
                <ListItemText primary={t('header.avatar.profile')} />
                <ChevronRightIcon sx={{ color: 'text.secondary' }} />
              </ListItemButton>
              <ListItemButton
                onClick={() => {
                  onClose?.();
                  navigate('/edit-password');
                }}
              >
                <ListItemIcon sx={{ minWidth: 'max-content', mr: 1.5 }}>
                  <LockOutlinedIcon sx={{ width: 20, height: 20 }} />
                </ListItemIcon>
                <ListItemText primary={t('header.avatar.changePassword')} />
                <ChevronRightIcon sx={{ color: 'text.secondary' }} />
              </ListItemButton>
              <ListItemButton
                onClick={() => {
                  onClose?.();
                  navigate('/attendance');
                }}
              >
                <ListItemIcon sx={{ minWidth: 'max-content', mr: 1.5 }}>
                  <AccessAlarmIcon sx={{ width: 20, height: 20 }} />
                </ListItemIcon>
                <ListItemText primary={t('header.avatar.workspaces')} />
                <ChevronRightIcon sx={{ color: 'text.secondary' }} />
              </ListItemButton>
              <ListItemButton
                onClick={() => {
                  onClose?.();
                  navigate('/tools/role-access/account');
                }}
              >
                <ListItemIcon sx={{ minWidth: 'max-content', mr: 1.5 }}>
                  <Box
                    component="img"
                    src={settingSvg}
                    alt="settings"
                    sx={{ width: 20, height: 20 }}
                  />
                </ListItemIcon>
                <ListItemText primary={t('header.avatar.personalSettings')} />
                <ChevronRightIcon sx={{ color: 'text.secondary' }} />
              </ListItemButton>
            </List>
            <Divider />
            <List>
              <ListItemButton>
                <ListItemIcon sx={{ minWidth: 'max-content', mr: 1.5 }}>
                  <Box
                    component="img"
                    src={helpSupportSvg}
                    alt="help support"
                    sx={{ width: 20, height: 20 }}
                  />
                </ListItemIcon>
                <ListItemText primary={t('header.avatar.helpAndSupport')} />
                <ChevronRightIcon sx={{ color: 'text.secondary' }} />
              </ListItemButton>
              <ListItemButton onClick={handleOpenLangMenu}>
                <ListItemIcon sx={{ minWidth: 'max-content', mr: 1.5 }}>
                  <Box
                    component="img"
                    src={normalizedLang === 'vi' ? vnSvg : gbSvg}
                    alt="language"
                    sx={{ width: 20, height: 20 }}
                  />
                </ListItemIcon>
                <ListItemText primary={languageLabel} />
                <ChevronRightIcon sx={{ color: 'text.secondary' }} />
              </ListItemButton>
            </List>
            <Menu
              anchorEl={langMenuAnchor}
              open={Boolean(langMenuAnchor)}
              onClose={handleCloseLangMenu}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              sx={{
                '& .MuiPaper-root': { borderRadius: '8px' },
                '& .MuiList-padding': { padding: '4px 6px !important', minWidth: 160 },
                '& .MuiMenuItem-root': { borderRadius: '8px' },
              }}
            >
              {languageOptions.map(opt => {
                const isActive = opt.code === normalizedLang;
                return (
                  <MenuItem
                    key={opt.code}
                    selected={isActive}
                    onClick={() => handleChangeLanguage(opt.code)}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 2,
                      px: 2,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                      <Box component="img" src={opt.icon} alt={opt.label} sx={{ width: 20, height: 20 }} />
                      <Typography sx={{ fontWeight: 600 }}>{opt.label}</Typography>
                    </Box>
                    {isActive ? <CheckIcon sx={{ color: '#EF6820', width: 18, height: 18 }} /> : null}
                  </MenuItem>
                );
              })}
            </Menu>
          </Box>
          <Divider />
          <Box sx={{ px: 2, py: 1 }}>
            <List>
              <ListItemButton
                onClick={() => {
                  setFooterMenuEl(null);
                  // Dispatch full logout flow similar to header profile menu
                  dispatch(logoutAction());
                  dispatch(clearTenant());
                  dispatch(setCheckIsRoleTherapist(false));
                  onClose?.();
                  handleLogout();
                }}
              >
                <ListItemIcon sx={{ minWidth: 'max-content', mr: 1.5 }}>
                  <LogoutOutlined fontSize="small" />
                </ListItemIcon>
                <ListItemText primary={t('header.avatar.logout')} />
              </ListItemButton>
            </List>
          </Box>
        </Box>
      )}
    </Drawer>
  );
}
