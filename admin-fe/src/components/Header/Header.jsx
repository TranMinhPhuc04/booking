import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Container,
  Menu,
  MenuItem,
  IconButton,
} from '@mui/material';
import { NavLink, useLocation } from 'react-router-dom';
import MenuHeader from './Content/MenuHeader';
import { useEffect, useMemo, useRef, useState } from 'react';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import { useTenant } from '../../context/TenantContext';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import PopperTool from '../Popper/PopperTool';
import HamburgerMenu from '../Popper/HamburgerMenu';
import Profile from './Content/Profile';
import { commonSettings, TENANT, USER } from '../../utils/settings';
import { useSelector } from 'react-redux';
import { usePermissions } from '../../context/PermissionContext';
import { useTranslation } from 'react-i18next';

const HeaderMobile = () => {
  const { tenants, tenant, tenantId, handleChangeTenant } = useTenant();
  const [anchorElTenant, setAnchorElTenant] = useState(null);
  const { userProfile: userData } = useSelector(state => state.UserReducer);
  const [logoSrc, setLogoSrc] = useState('/default-logo.png');
  const [isTherapist, setIsTherapist] = useState(false);
  const [openHamburger, setOpenHamburger] = useState(false);

  // useEffect(() => {
  //   const timer = setTimeout(() => {
  //     const user = getCurrentUser();
  //     if (user?.tenant) {
  //       setUserData(user);
  //     } else {
  //       setUserData(null);
  //     }
  //   }, 500);
  //   return () => clearTimeout(timer);
  // }, []);

  useEffect(() => {
    if (userData?.role !== 'therapist') {
      const therapist = false;
      const logo = therapist ? userData?.tenant?.logo : tenant?.logo;
      setIsTherapist(therapist);
      setLogoSrc(logo || null); // Nếu không có logo thì là null
    } else {
      setIsTherapist(false);
      setLogoSrc(null);
    }
  }, [userData, tenant]);

  return (
    <Box
      sx={{
        position: 'relative',
        height: 64,
        px: 2,
        display: 'flex',
        alignItems: 'center',
        width: '100%',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          pr: 6, // chừa chỗ cho nút hamburger tuyệt đối bên phải
        }}
      >
        <Box
          sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: 1 }}
          onClick={e => setAnchorElTenant(e.currentTarget)}
        >
          {/* Render logo nếu có logoSrc */}
          {logoSrc && (
            <Box
              component="img"
              sx={{
                width: '48px',
                height: '48px',
                flexShrink: 0,
                objectFit: 'contain',

                // objectFit: 'cover',
                borderRadius: '720px',
                border: '0.2px solid rgba(10, 13, 18, 0.12)',
                boxShadow: '0 -0.5px 0.5px 0 rgba(10, 13, 18, 0.10) inset, 0 1px 1px -0.5px rgba(10, 13, 18, 0.13), 0 1px 3px 0 rgba(10, 13, 18, 0.10), 0 1px 2px 0 rgba(10, 13, 18, 0.06)',
              }}
              src={logoSrc}
              alt="Logo"
            />
          )}
          {/* Tên thương hiệu */}
          {tenant?.name && (
            <Typography
              sx={{ fontWeight: 600, fontSize: '18px', lineHeight: '24px', color: '#1F2026' }}
            >
              {tenant.name}
            </Typography>
          )}
          {!isTherapist && <KeyboardArrowDownIcon sx={{ color: 'text.secondary', ml: 0.5 }} />}
        </Box>
        {!isTherapist && (
          <Menu
            anchorEl={anchorElTenant}
            open={Boolean(anchorElTenant)}
            onClose={() => setAnchorElTenant(null)}
            PaperProps={{
              sx: {
                mt: 1,
                width: 250,
                borderRadius: 2,
                '& .MuiMenuItem-root': {
                  px: 2,
                  py: 1,
                  borderRadius: 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                },
              },
            }}
          >
            {tenants.map(tenant => (
              <MenuItem
                key={tenant.tenant_id}
                value={tenant.tenant_id}
                selected={tenant.tenant_id === tenantId}
                onClick={() => {
                  handleChangeTenant(tenant.tenant_id);
                  setAnchorElTenant(null);
                }}
              >
                <Box
                  component="img"
                  src={tenant.logo}
                  alt={tenant.name}
                  sx={{ width: 30, height: 30, objectFit: 'contain' }}
                />
                <Typography>{tenant.name}</Typography>
              </MenuItem>
            ))}
          </Menu>
        )}
      </Box>

      <IconButton
        aria-label={openHamburger ? 'close menu' : 'open menu'}
        onClick={() => setOpenHamburger(v => !v)}
        sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}
      >
        {openHamburger ? <CloseIcon /> : <MenuIcon />}
      </IconButton>
      <HamburgerMenu open={openHamburger} onClose={() => setOpenHamburger(false)} offsetTop={64} />
    </Box>
  );
};

const HeaderDesktop = () => {
  const { t } = useTranslation('global');
  const { canView } = usePermissions();
  const canviewCalendar = canView('booking', 'view_booking_page');
  const canviewBookingID = canView('booking_list', 'bookingid-page');
  const location = useLocation();

  const navItemsHeader = useMemo(
    () => [
      {
        slug: 'calendar',
        label: t('header.nav.calendar'),
        path: '/calendar',
        disabled: canviewCalendar,
      },
      {
        slug: 'booking-id',
        label: t('header.nav.booking-id'),
        path: pathRoutes.staticRoutes.bookingIdList.path,
        disabled: canviewBookingID,
      },
      {
        slug: 'tools',
        label: t('header.nav.tools'),
        path: '/tools',
        disabled: true,
      },
    ],
    [t, canviewCalendar, canviewBookingID],
  );

  // Static data for Tools mega-menu (desktop hover) — mapped 1:1 theo Figma node 17198:14091

  // Hover state for Tools
  const [openTools, setOpenTools] = useState(false);
  const toolsAnchorRef = useRef(null);
  const [virtualAnchor, setVirtualAnchor] = useState(null);
  const centerToolsMenu = true; // always center horizontally in viewport

  const handleToolsToggle = () => setOpenTools(prev => !prev);
  const handleToolsClose = () => setOpenTools(false);

  // Compute a virtual anchor at viewport center X, aligned to the bottom of the Tools trigger
  const updateVirtualAnchor = () => {
    if (!toolsAnchorRef.current) return;
    const triggerRect = toolsAnchorRef.current.getBoundingClientRect();
    const top = triggerRect.bottom;
    const centerX = window.innerWidth / 2;
    const rect = {
      x: centerX,
      y: top,
      top,
      bottom: top,
      left: centerX,
      right: centerX,
      width: 0,
      height: 0,
      toJSON: () => { },
    };
    setVirtualAnchor({ getBoundingClientRect: () => rect, nodeType: 1 });
  };

  useEffect(() => {
    updateVirtualAnchor();
  }, [openTools]);

  useEffect(() => {
    const handle = () => updateVirtualAnchor();
    window.addEventListener('resize', handle);
    window.addEventListener('scroll', handle, true);
    return () => {
      window.removeEventListener('resize', handle);
      window.removeEventListener('scroll', handle, true);
    };
  }, []);

  const popperAnchor = centerToolsMenu ? virtualAnchor : toolsAnchorRef.current;

  // Refs cho navigation container
  const navContainerRef = useRef(null);
  const navItemsContainerRef = useRef(null);
  const [navItemsWidth, setNavItemsWidth] = useState(0);

  // Tính toán width của các nav items để đặt thanh xám
  useEffect(() => {
    const updateNavItemsWidth = () => {
      if (navItemsContainerRef.current) {
        const width = navItemsContainerRef.current.offsetWidth;
        setNavItemsWidth(width);
      }
    };

    // Delay một chút để đảm bảo DOM đã render
    const timer = setTimeout(() => {
      requestAnimationFrame(() => {
        updateNavItemsWidth();
      });
    }, 0);

    window.addEventListener('resize', updateNavItemsWidth);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateNavItemsWidth);
    };
  }, [navItemsHeader, location.pathname, openTools]);

  const [userData, setUserData] = useState(null);
  const { tenants, tenant, tenantId, handleChangeTenant } = useTenant();
  const [anchorElTenant, setAnchorElTenant] = useState(null);
  const [logoSrc, setLogoSrc] = useState('');
  useEffect(() => {
    const dataUser = commonSettings.getStorageJson(USER);
    setUserData(dataUser);
  }, []);

  useEffect(() => {
    const dataTenant = commonSettings.getStorageJson(TENANT);
    if (dataTenant) {
      const logo = tenant?.logo;
      setLogoSrc(logo || null); // Nếu không có logo thì là null
    } else {
      setLogoSrc(null);
    }
  }, [userData, tenant]);

  return (
    <Container
      sx={{
        width: { xl: '1440px !important', lg: '100%' },
        maxWidth: '1920px !important',
        padding: '0px 16px !important',
      }}
    >
      <Toolbar
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '0px 24px !important',
          alignItems: 'center',
          height: '76px',
          width: '100%',
          position: 'relative',
        }}
      >
        {/* Logo */}
        <Box
          sx={{
            display: 'flex',
            maxWidth: '202px',
            justifyContent: 'flex-start',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {logoSrc && (
            <>
              <Box
                sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
                onClick={e => setAnchorElTenant(e.currentTarget)}
              >
                <Box
                  component="img"
                  sx={{
                    width: '36px',
                    height: '36px',
                    boxShadow: '0px 1px 2px 0px #0A0D120F',
                    borderRadius: '50%',
                    border: '0.2px solid #0A0D121F',
                    flexShrink: 0,
                    objectFit: 'contain',
                    marginRight: '8px',
                    p: 0.5,
                  }}
                  src={logoSrc}
                />
                {/* render name of brand  */}
                <Typography
                  sx={{
                    fontWeight: 600,
                    fontSize: '16px',
                  }}
                >
                  {tenant?.name}
                </Typography>
                <KeyboardArrowDownIcon sx={{ color: 'text.secondary', ml: 0.5 }} />
              </Box>
              <Menu
                anchorEl={anchorElTenant}
                open={Boolean(anchorElTenant)}
                onClose={() => setAnchorElTenant(null)}
                PaperProps={{
                  sx: {
                    mt: 1,
                    width: 250,
                    borderRadius: 2,
                    '& .MuiMenuItem-root': {
                      px: 2,
                      py: 1,
                      borderRadius: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                    },
                  },
                }}
              >
                {tenants.map(tenant => (
                  <MenuItem
                    key={tenant.tenant_id}
                    value={tenant.tenant_id}
                    selected={tenant.tenant_id === tenantId}
                    onClick={() => {
                      handleChangeTenant(tenant.tenant_id);
                      setAnchorElTenant(null);
                    }}
                  >
                    <Box
                      component="img"
                      src={tenant.logo}
                      alt={tenant.name}
                      sx={{ width: 30, height: 30, objectFit: 'contain' }}
                    />
                    <Typography>{tenant.name}</Typography>
                  </MenuItem>
                ))}
              </Menu>
            </>
          )}
        </Box>

        {/* Phần giữa: flex: 1 - Nav links  */}
        <Box
          ref={navContainerRef}
          sx={{
            display: 'flex',
            // flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            alignSelf: 'flex-end',
            pb: '16px', 
          }}
        >
          {/* Container chứa các nav items */}
          <Box
            ref={navItemsContainerRef}
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '24px',
              position: 'relative',
              '&::before': {
                // Thanh xám - chỉ bằng width của các nav items
                content: '""',
                position: 'absolute',
                bottom: '-16px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: navItemsWidth > 0 ? `${navItemsWidth}px` : '0px',
                height: '1px',
                backgroundColor: '#E0E0E0',
              },
            }}
          >
            {navItemsHeader
            .filter(item => item.disabled)
            .map(item =>
              item.slug !== 'tools' ? (
                <Box
                  key={item.slug}
                  sx={{
                    display: 'flex',
                    width: 'max-content',
                    height: '32px',
                    justifyContent: 'center',
                    alignItems: 'center',
                    position: 'relative',
                    cursor: 'pointer',
                  }}
                >
                  <NavLink
                    to={item.path}
                    style={{
                      display: 'flex',
                      width: 'max-content',
                      height: '32px',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '4px',
                      flexShrink: 0,
                      textDecoration: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {({ isActive }) => (
                      <Typography
                        sx={{
                          // Khi Tools mở, không highlight bất kỳ NavLink nào
                          color: openTools ? '#1F2026' : (isActive ? '#F36F40' : '#1F2026'),
                          fontSize: '16px',
                          fontStyle: 'normal',
                          fontWeight: 600,
                          lineHeight: '24px',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            color: '#F36F40',
                          },
                        }}
                      >
                        {item.label}
                      </Typography>
                    )}
                  </NavLink>
                  {/* Thanh cam - chỉ hiển thị khi active và Tools không mở */}
                  {location.pathname === item.path || location.pathname.startsWith(item.path + '/') ? (
                    !openTools && (
                      <Box
                        sx={{
                          position: 'absolute',
                          bottom: '-15px',
                          left: 0,
                          right: 0,
                          height: '3px',
                          backgroundColor: '#F36F40',
                          transition: 'opacity 0.3s ease',
                        }}
                      />
                    )
                  ) : null}
                </Box>
              ) : (
                <Box
                  key={item.slug}
                  ref={el => {
                    if (el) toolsAnchorRef.current = el;
                  }}
                  onClick={handleToolsToggle}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    height: '32px',
                    cursor: 'pointer',
                    gap: '6px',
                    position: 'relative',
                    '&:hover': {
                      '& .MuiTypography-root': {
                        color: '#F36F40',
                      },
                      '& svg': {
                        color: '#F36F40',
                      },
                    },
                  }}
                  aria-haspopup="menu"
                  aria-expanded={openTools ? 'true' : undefined}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToolsToggle();
                    }
                    if (e.key === 'Escape') handleToolsClose();
                  }}
                >
                  <Typography
                    sx={{
                      color: openTools ? '#F36F40' : '#1F2026',
                      fontSize: '16px',
                      fontStyle: 'normal',
                      fontWeight: 600,
                      lineHeight: '24px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {item.label}
                  </Typography>
                  <KeyboardArrowDownIcon
                    sx={{
                      color: openTools ? '#F36F40' : 'text.secondary',
                      transition: 'transform 0.2s ease, color 0.2s ease',
                      transform: openTools ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  />
                  {/* Thanh cam - chỉ hiển thị khi Tools mở */}
                  {openTools && (
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: '-15px',
                        left: 0,
                        right: 0,
                        height: '3px',
                        backgroundColor: '#F36F40',
                      }}
                    />
                  )}
                </Box>
              )
            )}
          </Box>
        </Box>

        {/* Tools Popper (desktop hover) */}
        <PopperTool
          open={openTools && Boolean(popperAnchor)}
          anchorEl={popperAnchor}
          onClose={handleToolsClose}
          triggerRef={toolsAnchorRef}
        />
        
        {/* Menu */}
        <Box
          sx={{
            display: 'flex',
            maxWidth: '400px',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <MenuHeader />
        </Box>
      </Toolbar>
    </Container>
  );
};

const Header = ({ isMobile }) => {
  const appBarStyle = {
    top: 0,
    left: 0,
    right: 0,
    display: 'flex',
    alignItems: 'center',
    margin: { md: '0 auto' },
    alignItems: 'center',
  };

  return (
    <AppBar
      style={{
        borderBottom: '1px solid #E0E0E0',
      }}
      position="fixed"
      color="inherit"
      elevation={0}
      // sx={appBarStyle}
      sx={{
        top: 0,
        left: 0,
        right: 0,
        width: '100vw',
        maxWidth: '100vw', // tránh bị kế thừa max-width
        zIndex: theme => theme.zIndex.appBar,
      }}
    >
      {isMobile ? <HeaderMobile /> : <HeaderDesktop />}
    </AppBar>
  );
};

export default Header;
