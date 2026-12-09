import { useEffect, useState } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import Divider from '@mui/material/Divider';
import { Link, useLocation, useNavigate } from 'react-router-dom';

// project import

// assets
import LogoutOutlined from '@ant-design/icons/LogoutOutlined';
import SettingOutlined from '@ant-design/icons/SettingOutlined';
import AccessAlarmIcon from '@mui/icons-material/AccessAlarm';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import UserOutlined from '@ant-design/icons/UserOutlined';
import userSvg from '../../../assets/svg/menu-header/user.svg';
import workSpaceSvg from '../../../assets/svg/menu-header/work-space.svg';
import helpSupportSvg from '../../../assets/svg/menu-header/help-support.svg';
import settingSvg from '../../../assets/svg/menu-header/setting.svg';
import logoutSvg from '../../../assets/svg/menu-header/log-out.svg';
import { avatar1 } from '../../../assets/images';
import { commonSettings, USER_NAME } from '../../../utils/settings';
import { handleLogout } from '../../../helpers';
import { useDispatch } from 'react-redux';
import { clearTenant, setCheckIsRoleTherapist } from '../../../store/reducers/tenant.reducer';
import { logout } from '../../../store/reducers/user.reducer';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

function a11yProps(index) {
  return {
    id: `profile-tab-${index}`,
    'aria-controls': `profile-tabpanel-${index}`,
  };
}

// ==============================|| HEADER CONTENT - PROFILE ||============================== //

export default function Profile() {
  const { t } = useTranslation('global');
  const dispatch = useDispatch();
  const theme = useTheme();
  const { userProfile } = useSelector(state => state.UserReducer);
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const open = Boolean(menuAnchorEl);
  const navigate = useNavigate();
  const handleToggle = event => {
    setMenuAnchorEl(prev => (prev ? null : event.currentTarget));
  };

  const handleClose = routeNavigate => {
    setMenuAnchorEl(null);
    if (routeNavigate) {
      setTimeout(() => {
        navigate(routeNavigate);
      }, 100);
    }
  };
  const { name, role } = userProfile || {};
  const location = useLocation();

  const iconBackColorOpen = 'grey.100';

  const getInitials = fullName => {
    if (!fullName || typeof fullName !== 'string') return 'US';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    const first = parts[0][0] || '';
    const last = parts[parts.length - 1][0] || '';
    return `${first}${last}`.toUpperCase();
  };

  // Close menu on route changes to avoid persisting open menu
  useEffect(() => {
    setMenuAnchorEl(null);
  }, [location.pathname]);

  return (
    <Box sx={{ flexShrink: 0, ml: 0.75 }}>
      <ButtonBase
        sx={{
          p: 0.25,
          bgcolor: open ? iconBackColorOpen : 'transparent',
          borderRadius: 1,
          '&:hover': { bgcolor: 'secondary.lighter' },
          '&:focus-visible': {
            outline: `2px solid ${theme.palette.secondary.dark}`,
            outlineOffset: 2,
          },
          minWidth: '135px',
          justifyContent: 'flex-start',
          '&:hover': {
            bgcolor: 'unset',
          },
        }}
        aria-label="open profile"
        aria-controls={open ? 'profile-menu' : undefined}
        aria-haspopup="true"
        onClick={handleToggle}
      >
        <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 0.5 }}>
          <Box sx={{ position: 'relative', width: 32, height: 32 }}>
            <Box
              aria-hidden
              sx={{
                width: 32,
                height: 32,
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
                  fontSize: '14px',
                  lineHeight: '20px',
                  fontWeight: 600,
                  color: '#EF6820',
                }}
              >
                {getInitials(name || 'User')}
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
          <Stack spacing={0.25}>
            <Typography
              component="div"
              sx={{
                fontFamily: 'Inter',
                fontSize: '14px',
                lineHeight: '20px',
                fontWeight: 600,
                color: '#181D27',
                textTransform: 'capitalize',
              }}
            >
              {name || 'User'}
            </Typography>
            <Typography
              component="div"
              sx={{
                fontFamily: 'Inter',
                fontSize: '12px',
                lineHeight: '18px',
                fontWeight: 400,
                color: '#535862',
                marginTop: '0px !important',
                textAlign: 'left',
              }}
            >
              {role || 'No Role'}
            </Typography>
          </Stack>
        </Stack>
      </ButtonBase>
      <Menu
        id="profile-menu"
        anchorEl={menuAnchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        keepMounted={false}
        MenuListProps={{ onClick: handleClose }}
        sx={{
          '& .MuiPaper-rounded': {
            borderRadius: '8px',
          },
          '& .MuiList-padding': {
            padding: '4px 6px !important',
            minWidth: '200px',
          },
          '& .MuiMenuItem-root': {
            padding: '6px 10px',
            borderRadius: '8px',
          },
          '& .MuiListItemIcon-root': {
            minWidth: 'max-content !important',
            marginRight: '12px',
          },
          '& .MuiTypography-root': {
            fontSize: '14px',
            fontWeight: '600',
            lineHeight: '20px',
            color: '#414651',
            textTransform: 'capitalize',
          },
        }}
      >
        <MenuItem
          onClick={() => {
            handleClose('/profile');
          }}
        >
          <ListItemIcon>
            <Box component="img" src={userSvg} alt="user" sx={{ width: 12, height: 12 }} />
          </ListItemIcon>
          <Typography>{t('header.avatar.profile')}</Typography>
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose('/edit-password');
          }}
        >
          <ListItemIcon>
            <LockOutlinedIcon sx={{ width: 12, height: 12 }} />
          </ListItemIcon>
          <Typography>{t('header.avatar.changePassword')}</Typography>
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose('/attendance');
          }}
        >
          <ListItemIcon>
            <AccessAlarmIcon sx={{ width: 12, height: 12 }} />
          </ListItemIcon>
          <Typography>{t('header.avatar.workspaces')}</Typography>
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose('/tools/role-access/account');
          }}
        >
          <ListItemIcon>
            <Box component="img" src={settingSvg} alt="settings" sx={{ width: 12, height: 12 }} />
          </ListItemIcon>
          <Typography>{t('header.avatar.personalSettings')}</Typography>
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            handleClose();
          }}
        >
          <ListItemIcon>
            <Box
              component="img"
              src={helpSupportSvg}
              alt="help support"
              sx={{ width: 12, height: 12 }}
            />
          </ListItemIcon>
          <Typography>{t('header.avatar.helpAndSupport')}</Typography>
        </MenuItem>
        <MenuItem
          onClick={() => {
            dispatch(logout());
            dispatch(clearTenant());
            dispatch(setCheckIsRoleTherapist(false));
            handleLogout();
            handleClose();
          }}
        >
          <ListItemIcon>
            <Box component="img" src={logoutSvg} alt="logout" sx={{ width: 12, height: 12 }} />
          </ListItemIcon>
          <Typography>{t('header.avatar.logout')}</Typography>
        </MenuItem>
      </Menu>
    </Box>
  );
}
