import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  Paper,
  TextField,
  Button,
  Divider,
  Stack,
  CircularProgress,
} from '@mui/material';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import passcodeLock from '../../assets/svg/passcode-lock.svg';
import { useTranslation } from 'react-i18next';
import EditAccess from '../RoleAccess/Children/EditAccess';
import { RolesService } from '../../services/Roles.services';
import { useNotification } from '../../context/NotificationContext';

const Account = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation('global');
  const { notification } = useNotification();
  const tRole = (key, def) => t(`roleAccess.editAccess.page.${key}`, { defaultValue: def });
  const [activeTab, setActiveTab] = useState(1); // Staff access tab is active by default (My details is disabled)
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [loading, setLoading] = useState(false);

  // Handle navigation state from RoleAccess
  useEffect(() => {
    if (location.state) {
      const {
        activeTab: navActiveTab,
        showEditAccess: navShowEditAccess,
        selectedStaff: navSelectedStaff,
      } = location.state;

      if (navActiveTab !== undefined) {
        setActiveTab(navActiveTab);
      }

      if (navShowEditAccess && navSelectedStaff) {
        setSelectedStaff(navSelectedStaff);
        // Update URL with user_id for reload persistence
        // Chỉ update URL, không fetch lại vì đã có data từ navigation state
        setSearchParams({ user_id: navSelectedStaff.staff.id });
      }

      // Clear navigation state
      window.history.replaceState({}, document.title);
    }
  }, [location.state, setSearchParams]);

  // Fetch user data when user_id is in URL (for reload scenario or when switching back to Staff access tab)
  useEffect(() => {
    const userId = searchParams.get('user_id');

    // Fetch if there's a user_id in URL but no selectedStaff, or if selectedStaff doesn't match the user_id
    // Nhưng không fetch nếu đã có permissions trong selectedStaff (tránh gọi API trùng lặp)
    if (
      userId &&
      (!selectedStaff || selectedStaff?.staff?.id !== Number(userId)) &&
      !(selectedStaff?.permissions && Object.keys(selectedStaff.permissions).length > 0)
    ) {
      const fetchUserData = async () => {
        try {
          setLoading(true);
          // Fetch permissions and locations
          const permissionResponse = await RolesService.getPermissionByUserId(userId);
          const responseData = permissionResponse?.data?.data;

          // Fetch user info from getAllUserAndRole
          const userListResponse = await RolesService.getAllUserAndRole({
            page: 1,
            per_page: 1000, // Get all to find the user
          });

          const users = userListResponse?.data?.data?.users || [];
          const user = users.find(u => String(u.id) === String(userId));

          if (user) {
            const getInitials = (firstName, lastName) => {
              const first = firstName?.charAt(0)?.toUpperCase() || '';
              const last = lastName?.charAt(0)?.toUpperCase() || '';
              return `${first}${last}` || '??';
            };

            const staff = {
              id: user.id,
              name: user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
              email: user.email || user.phone || '',
              avatar: user.avatar,
              first_name: user.first_name,
              last_name: user.last_name,
              initials: getInitials(user.first_name, user.last_name),
              role: user.role,
              roleCode: user.role?.code || '',
              status: user.status,
              locations: responseData?.locations || [],
            };

            setSelectedStaff({
              staff,
              permissions: responseData?.permissions || {},
            });

            // Only switch to Staff access tab if we're coming from navigation state
            if (location.state?.showEditAccess) {
              setActiveTab(1);
            }
          } else {
            notification({
              message: 'User not found',
              severity: 'error',
              duration: 4000,
            });
            // Remove user_id from URL
            setSearchParams(prev => {
              const newParams = new URLSearchParams(prev);
              newParams.delete('user_id');
              return newParams;
            });
          }
        } catch (error) {
          console.error('Failed to fetch user data:', error);
          notification({
            message: 'Failed to load user data. Please try again.',
            severity: 'error',
            duration: 4000,
          });
        } finally {
          setLoading(false);
        }
      };

      fetchUserData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get('user_id'), activeTab]);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    // Keep user_id in URL when switching tabs to maintain state
    // Only remove when explicitly navigating away (e.g., back to RoleAccess)
  };

  const handleBackToList = () => {
    // Remove user_id from URL before navigating
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev);
      newParams.delete('user_id');
      return newParams;
    });
    navigate('/tools/role-access');
  };

  const TabPanel = ({ children, value, index, ...other }) => {
    return (
      <div
        role="tabpanel"
        hidden={value !== index}
        id={`account-tabpanel-${index}`}
        aria-labelledby={`account-tab-${index}`}
        {...other}
      >
        {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
      </div>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box sx={{ display: 'flex' }}>
        {/* Vertical Tabs */}
        <Box sx={{ minWidth: 170 }}>
          <Typography
            variant="caption"
            sx={{ fontWeight: 600, color: '#717680', mb: 1, letterSpacing: 0.5 }}
          >
            {tRole('account.section', 'ACCOUNT')}
          </Typography>
          <Tabs
            orientation="vertical"
            value={activeTab}
            onChange={handleTabChange}
            sx={{
              '& .MuiTabs-indicator': {
                left: 0,
                width: 2,
                backgroundColor: '#F36F40',
              },
              '& .MuiTab-root': {
                alignItems: 'flex-start',
                textAlign: 'left',
                minHeight: 32,
                padding: '2px 12px',
                fontSize: '14px',
                textTransform: 'none',
                marginBottom: '10px',
                '&.Mui-selected': {
                  color: '#F05123',
                  fontWeight: 600,
                },
              },
            }}
          >
            <Tab label={tRole('account.tabs.myDetails', 'My details')} disabled/>
            <Tab label={tRole('account.tabs.staffAccess', 'Staff access')} />
          </Tabs>
        </Box>

        {/* Content */}
        <Box sx={{ flex: 1 }}>
          <TabPanel value={activeTab} index={0}>
            {/* Login Details Section */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {/* Section Header */}
              <Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 600, color: '#181D27', mb: 0.5, fontSize: '18px' }}
                >
                  Login details
                </Typography>
                <Typography variant="body2" sx={{ color: '#181D27', fontSize: '14px' }}>
                  Account owner
                </Typography>
                <Divider sx={{ mt: 2.5, borderColor: '#E9EAEB' }} />
              </Box>

              {/* Form Section */}
              <Box>
                {/* Form Content */}
                <Box sx={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Left - Labels */}
                  <Box sx={{ minWidth: 300 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, color: '#414651', mb: 0.5, fontSize: '14px' }}
                    >
                      Logged in as
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#535862', fontSize: '14px' }}>
                      This will be displayed on your profile.
                    </Typography>
                  </Box>

                  {/* Right - Email field */}
                  <Box sx={{ flex: 1, minWidth: 420 }}>
                    <TextField
                      fullWidth
                      value="olivia@komo.com"
                      disabled
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          backgroundColor: '#FAFAFA',
                          '& fieldset': {
                            borderColor: '#D5D7DA',
                          },
                          '&.Mui-disabled': {
                            '& fieldset': {
                              borderColor: '#D5D7DA',
                            },
                          },
                        },
                        '& .MuiInputBase-input': {
                          color: '#717680',
                          fontSize: '16px',
                        },
                      }}
                    />
                  </Box>
                </Box>

                {/* Actions row */}
                <Box sx={{ display: 'flex', gap: 3, mt: 3 }}>
                  <Button
                    variant="outlined"
                    startIcon={<MailOutlineIcon fontWeight="700" sx={{ width: 20, height: 20 }} />}
                    sx={{
                      backgroundColor: '#EFF8FF',
                      borderColor: '#EFF8FF',
                      color: '#2E90FA',
                      textTransform: 'none',
                      fontSize: '16px',
                      fontWeight: 500,
                      padding: '10px 14px',
                      borderRadius: '8px',
                      '&:hover': {
                        backgroundColor: '#EFF8FF',
                        borderColor: '#EFF8FF',
                      },
                    }}
                  >
                    Change email address
                  </Button>

                  <Button
                    variant="outlined"
                    startIcon={
                      <Box
                        component="img"
                        src={passcodeLock}
                        alt="passcode lock"
                        sx={{ width: 20, height: 20 }}
                      />
                    }
                    sx={{
                      backgroundColor: '#EFF8FF',
                      borderColor: '#EFF8FF',
                      color: '#2E90FA',
                      textTransform: 'none',
                      fontSize: '16px',
                      fontWeight: 500,
                      padding: '10px 14px',
                      borderRadius: '8px',
                      '&:hover': {
                        backgroundColor: '#EFF8FF',
                        borderColor: '#EFF8FF',
                      },
                    }}
                  >
                    Change Password
                  </Button>
                </Box>
              </Box>
            </Box>
          </TabPanel>

          <TabPanel value={activeTab} index={1}>
            {loading ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <CircularProgress sx={{ color: '#F36F40' }} />
              </Box>
            ) : selectedStaff ? (
              <EditAccess staff={selectedStaff} onBack={handleBackToList} />
            ) : (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <Typography variant="body1" sx={{ color: '#717680', mb: 2 }}>
                  {tRole('account.staffAccess.empty', 'Please select a staff member to edit access.')}
                </Typography>
                <Button
                  variant="contained"
                  onClick={() => navigate('/tools/role-access')}
                  sx={{
                    backgroundColor: '#F36F40',
                    textTransform: 'none',
                    '&:hover': {
                      backgroundColor: '#E55A2B',
                    },
                  }}
                >
                  {tRole('account.staffAccess.goToRoleAccess', 'Go to Role Access')}
                </Button>
              </Box>
            )}
          </TabPanel>
        </Box>
      </Box>
    </Container>
  );
};

export default Account;
