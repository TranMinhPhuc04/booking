import { Header } from '../components';
import { Box, Typography, useTheme, IconButton } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import { useMediaQuery } from '@mui/material';
import TabBar from '../components/Header/Content/TabBar';
import { useBreadcrumb } from '../hooks/useBreadCrumb';
import { NavLink } from 'react-router-dom';
import HomeLineIcon from '../assets/svg/home-line.svg';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import './style.css';
import TabsPage from '../components/Tabs/TabsPage';
import { locationTabs } from '../constants/tabItem';

const HomeLayout = () => {
  const breadcrumb = useBreadcrumb();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));

  const isPathActive = itemUrl => {
    // Nếu là dynamic path (chứa :id)
    if (itemUrl.includes(':id')) {
      const pattern = itemUrl.replace(/:[^/]+/g, '[^/]+');
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(location.pathname);
    }
    // Nếu là static path
    return location.pathname === itemUrl;
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%', backgroundColor: 'white' }}>
      <Header isMobile={isMobile} />
      <Box
        component="main"
        sx={{
          width: '100%',
          flexGrow: 1,
          // mobile remove padding
          padding: { md: '40px 24px', xs: '16px' },
          marginTop: { md: '90px', xs: '80px' },
          marginBottom: { md: '90px', xs: '80px' },
          paddingBottom: '100px',
        }}
      >
        {location.pathname !== '/' && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2,
              px: { md: 3 },
            }}
          >
            {/* Home Icon */}
            <IconButton
              component={NavLink}
              to="/"
              sx={{
                p: 0.5,
                borderRadius: '6px',
                '&:hover': {
                  backgroundColor: 'rgba(0, 0, 0, 0.04)',
                },
              }}
            >
              <img
                src={HomeLineIcon}
                alt="Home"
                style={{
                  width: '20px',
                  height: '20px',
                  cursor: 'pointer'
                }}
              />
            </IconButton>

            {/* Breadcrumb Items */}
            {breadcrumb.map((item, index) => (
              <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {/* Chevron Right Separator */}
                <ChevronRightIcon
                  sx={{
                    fontSize: '16px',
                    color: '#757575',
                    width: '16px',
                    height: '16px'
                  }}
                />

                {/* Breadcrumb Item */}
                {isPathActive(item.url) ? (
                  // Current page - có background xám nhạt
                  <Box
                    sx={{
                      px: 1,
                      py: 0.5,
                      borderRadius: '6px',
                      backgroundColor: '#FAFAFA',
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: '14px',
                        fontWeight: 600,
                        color: '#414651',
                        textDecoration: 'none',
                      }}
                    >
                      {item.label}
                    </Typography>
                  </Box>
                ) : (
                  // Non-current page - màu xám
                  <NavLink
                    to={item.url}
                    className="breadcrumb-item"
                  >
                    {item.label}
                  </NavLink>
                )}
              </Box>
            ))}
          </Box>
        )}
        <Outlet />
      </Box>
    </Box>
  );
};

export default HomeLayout;
