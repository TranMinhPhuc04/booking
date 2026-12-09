import { NavLink, useLocation } from 'react-router-dom';
import { Box, BottomNavigation, BottomNavigationAction } from '@mui/material';
import PersonSearchOutlinedIcon from '@mui/icons-material/PersonSearchOutlined';
import { map, findIndex, startsWith } from 'lodash';
import { BookingIcon } from '../../Icons';
import { pathRoutes } from '../../../constants/breadcrumbPaths';

const navItems = [
  {
    label: 'Roster',
    path: pathRoutes.staticRoutes.roster.path,
    icon: <PersonSearchOutlinedIcon />,
  },
  // {
  //   label: 'Booking',
  //   path: '/therapist/booking-list',
  //   icon: <BookingIcon />,
  // },
  {
    label: 'Booking ID',
    path: '/booking-id-list',
    icon: <BookingIcon />,
  },
  {
    label: 'Tools',
    path: '/tools',
    icon: <BookingIcon />,
  },
];

export default function TabBar() {
  const location = useLocation();

  const getActiveIndex = () => {
    return findIndex(navItems, item => {
      if (item.path === '/') {
        return location.pathname === '/';
      }
      return startsWith(location.pathname, item.path);
    });
  };

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        width: '100%',
        height: '83px',
        zIndex: 1000,
        alignItems: 'flex-start',
        flexShrink: 0,
      }}
    >
      <BottomNavigation
        showLabels
        value={getActiveIndex()}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 42px',
          flexShrink: 0,
          height: '83px',
          background: 'rgba(255, 255, 255, 0.75)',
          backgroundBlendMode: 'hard-light',
          boxShadow: '0px -0.33px 0px 0px rgba(0, 0, 0, 0.30)',
          backdropFilter: 'blur(25px)',
        }}
      >
        {map(navItems, item => {
          return (
            <BottomNavigationAction
              key={item.label}
              label={item.label}
              icon={item.icon}
              component={NavLink}
              to={item.path}
              sx={{
                position: 'relative',
                display: 'flex',
                maxWidth: '100px',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                flexShrink: 0,
                transition: 'all 0.3s ease',
                color: 'inherit',

                '&::before': {
                  content: '""',
                  position: 'absolute',
                  bottom: 0,
                  width: '50px',
                  height: '2px',
                  backgroundColor: '#F36F40',
                  transform: 'scaleX(0)',
                  transition: 'transform 0.3s ease',
                  transformOrigin: 'center',
                },

                '&:hover::before': {
                  transform: 'scaleX(1)',
                },

                '&.active': {
                  color: '#F36F40',
                  '&::before': {
                    transform: 'scaleX(1)',
                  },
                },

                '& svg': {
                  fill: 'currentColor',
                  stroke: 'currentColor',
                },
                '& svg path': {
                  stroke: 'currentColor',
                },
              }}
            />
          );
        })}
      </BottomNavigation>
    </Box>
  );
}
