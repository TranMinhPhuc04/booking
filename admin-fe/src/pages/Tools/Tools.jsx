import { Box, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { toolMenu } from '../../constants/tool';
import Grid from '@mui/material/Grid2';
import { useTitle } from '../../hooks';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import Container from '../../components/Container/Container';
import { usePermissions } from '../../context/PermissionContext';


export default function Tools() {
  const { hasPermission } = usePermissions()
  useTitle(pathRoutes.staticRoutes.tools.name);

  const handleItemClick = (item, event) => {
    if (!item.isActive) {
      event.preventDefault();
      return false;
    }
  };

  return (
    <Container>
      <Grid container sx={{ width: '100%' }} spacing={2}>
        {toolMenu.filter(item => hasPermission(item.permissionKey)).map((item, index) => (
          <Grid size={{ xs: 4, md: 2 }} key={index}>
            <Box
              component={item.isActive ? Link : 'div'}
              to={item.isActive ? item.path : undefined}
              onClick={event => handleItemClick(item, event)}
              sx={{
                minWidth: '108px',
                maxWidth: '120px',
                height: '124px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: '16px',
                border: '2px solid',
                borderColor: item.isActive ? '#D1D1D6' : '#E0E0E0',
                background: item.isActive ? 'rgba(246, 139, 70, 0.10)' : 'rgba(240, 240, 240, 0.5)',
                textDecoration: 'none',
                cursor: item.isActive ? 'pointer' : 'not-allowed',
                opacity: item.isActive ? 1 : 0.7,
                transition: 'all 0.2s ease-in-out',
                '&:hover': item.isActive
                  ? {
                    borderColor: '#F68B46',
                    background: 'rgba(246, 139, 70, 0.15)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
                  }
                  : {},
              }}
            >
              <Box
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <Box
                  sx={{
                    width: '68px',
                    height: '68px',
                    opacity: item.isActive ? 1 : 0.7,
                  }}
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                >
                  {item.icon}
                </Box>
                <Typography
                  component="p"
                  sx={{
                    fontSize: '12px',
                    fontWeight: 600,
                    lineHeight: '18px',
                    color: item.isActive ? '#F36F40' : '#9E9E9E',
                    textAlign: 'center',
                  }}
                >
                  {item.name}
                </Typography>
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
