import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  Typography,
  Chip,
  Button,
  IconButton,
  CircularProgress,
  Pagination,
  Stack,
} from '@mui/material';
import { PersonOff } from '@mui/icons-material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
// Navigation removed: no routing to account/:userId here
import { RolesService } from '../../../services/Roles.services';
import { useTranslation } from 'react-i18next';

const TableUserPermissions = ({ searchTerm = '', roleFilter = 'all', onEditAccess }) => {
  const { t } = useTranslation('global');
  const tRole = (key, def) => t(`roleAccess.editAccess.${key}`, { defaultValue: def });
  const [staffData, setStaffData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    total: 0,
    per_page: 20,
    current_page: 1,
    last_page: 1,
    from: 0,
    to: 0
  });
  const [currentPage, setCurrentPage] = useState(1);

  const getInitials = (firstName, lastName) => {
    const first = firstName?.charAt(0)?.toUpperCase() || '';
    const last = lastName?.charAt(0)?.toUpperCase() || '';
    return `${first}${last}` || '??';
  };

  const fetchUserAndRoles = useCallback(async () => {
    try {
      setLoading(true);
      const response = await RolesService.getAllUserAndRole({
        search: searchTerm,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        page: currentPage,
        per_page: 20
      });
      const users = response?.data?.data?.users || [];
      const paginationData = response?.data?.data?.pagination || {};

      const mappedData = users.map(user => {
        let access = 'none';
        if (!user.role) {
          access = 'none';
        } else if (user.role.is_super_admin === true) {
          access = 'full';
        } else {
          access = 'edit';
        }

        return {
          id: user.id,
          name: user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
          email: user.email || user.phone || '',
          avatar: user.avatar,
          initials: getInitials(user.first_name, user.last_name),
          role: user.role?.display_name || user.role?.name || 'No Role',
          roleCode: user.role?.code || '',
          status: user.status === 'ACTIVE' ? 'active' : 'inactive',
          access,
        };
      });

      setStaffData(mappedData);
      setPagination(paginationData);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      setStaffData([]);
      setPagination({
        total: 0,
        per_page: 20,
        current_page: 1,
        last_page: 1,
        from: 0,
        to: 0
      });
    } finally {
      setLoading(false);
    }
  }, [searchTerm, roleFilter, currentPage]);

  useEffect(() => {
    fetchUserAndRoles();
  }, [fetchUserAndRoles]);

  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, roleFilter]);

  const handlePageChange = (event, newPage) => {
    setCurrentPage(newPage);
  };

  const handleAccessChange = (staffId, newAccess) => {
    setStaffData(prev =>
      prev.map(staff => (staff.id === staffId ? { ...staff, access: newAccess } : staff))
    );
  };

  const handleEditAccess = async staff => {
    try {
      const response = await RolesService.getPermissionByUserId(staff.id);
      const permissions = response?.data?.data?.permissions;
      if (typeof onEditAccess === 'function') {
        onEditAccess({ staff, permissions });
      }
    } catch (error) {
      console.error('Failed to get permissions:', error);
    }
  };


  const getStatusChip = status => {
    if (status === 'active') {
      return (
        <Chip
          label={tRole('table.status.active', 'Active')}
          size="small"
          sx={{
            backgroundColor: '#ECFDF3',
            color: '#067647',
            border: '1px solid #ABEFC6',
            fontSize: '12px',
            fontWeight: 500,
            height: '24px',
            '& .MuiChip-label': {
              padding: '2px 8px 2px 6px',
              marginLeft: '2px',
            },
          }}
          icon={
            <Box
              sx={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#17B26A',
                marginLeft: '1px',
                // marginRight: '2px',
              }}
            />
          }
        />
      );
    } else {
      return (
        <Chip
          label={tRole('table.status.inactive', 'Inactive')}
          size="small"
          sx={{
            backgroundColor: '#FAFAFA',
            color: '#414651',
            border: '1px solid #E9EAEB',
            fontSize: '12px',
            fontWeight: 500,
            height: '24px',
            '& .MuiChip-label': {
              padding: '2px 8px 2px 6px',
              marginLeft: '2px',
            },
          }}
          icon={
            <Box
              sx={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#717680',
                marginLeft: '1px',
              }}
            />
          }
        />
      );
    }
  };

  const getAccessButton = (access, staffId, staff, isDisabled = false) => {
    if (isDisabled) {
      return null;
    }

    if (access === 'full') {
      return (
        <Button
          variant="text"
          size="small"
          onClick={() => handleEditAccess(staff)}
          sx={{
            color: '#535862',
            fontSize: '14px',
            fontWeight: 500,
            textTransform: 'none',
            padding: '8px 12px',
            borderRadius: '8px',
            '&:hover': {
              backgroundColor: 'rgba(0, 0, 0, 0.04)',
            },
          }}
        >
          {tRole('table.actions.fullAccess', 'Full access')}
        </Button>
      );
    } else if (access === 'edit') {
      return (
        <Button
          variant="text"
          size="small"
          onClick={() => handleEditAccess(staff)}
          sx={{
            color: '#2E90FA',
            backgroundColor: '#EFF8FF',
            fontSize: '14px',
            fontWeight: 500,
            textTransform: 'none',
            padding: '8px 12px',
            borderRadius: '8px',
            whiteSpace: 'nowrap',
            '&:hover': {
              backgroundColor: '#E0F2FE',
            },
          }}
        >
          {tRole('table.actions.editAccess', 'Edit access')}
        </Button>
      );
    } else {
      return (
        <Button
          variant="text"
          size="small"
          onClick={() => handleAccessChange(staffId, 'edit')}
          sx={{
            color: '#2E90FA',
            backgroundColor: '#EFF8FF',
            fontSize: '14px',
            fontWeight: 500,
            textTransform: 'none',
            padding: '8px 12px',
            borderRadius: '8px',
            whiteSpace: 'nowrap',
            '&:hover': {
              backgroundColor: '#E0F2FE',
            },
          }}
        >
          {tRole('table.actions.giveAccess', 'Give access')}
        </Button>
      );
    }
  };

  const getAvatarColor = initials => {
    const colors = [
      '#FEF3EC',
      '#EFF8FF',
      '#F0FDF4',
      '#FEF2F2',
      '#FFFBEB',
      '#F0F9FF',
      '#F5F3FF',
      '#FDF4FF',
      '#F0FDFA',
      '#FFF7ED',
    ];
    const index = initials.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getAvatarTextColor = initials => {
    const colors = [
      '#F36F40',
      '#2E90FA',
      '#17B26A',
      '#F04438',
      '#F79009',
      '#0BA5EC',
      '#8B5CF6',
      '#C11574',
      '#0D9488',
      '#EA580C',
    ];
    const index = initials.charCodeAt(0) % colors.length;
    return colors[index];
  };

  return (
    <Box>
      {/* Table */}
      <TableContainer
        component={Paper}
        sx={{
          borderRadius: '12px',
          boxShadow: 'none',
          overflowX: 'auto',
          '&::-webkit-scrollbar': {
            height: '8px',
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: '#f1f1f1',
            borderRadius: '4px',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#c1c1c1',
            borderRadius: '4px',
            '&:hover': {
              backgroundColor: '#a8a8a8',
            },
          },
        }}
      >
        <Table sx={{ minWidth: 800 }}>
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  width: '25%',
                  borderBottom: '1px solid #E9EAEB',
                  padding: '12px 8px 12px 24px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#535862',
                  lineHeight: '18px',
                  '&::after': {
                    display: 'none',
                  },
                }}
              >
                {tRole('table.headers.name', 'Name')}
              </TableCell>
              <TableCell
                sx={{
                  width: '20%',
                  borderBottom: '1px solid #E9EAEB',
                  padding: '12px 4px 12px 8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#717680',
                  lineHeight: '18px',
                  '&::after': {
                    display: 'none',
                  },
                }}
              >
                {tRole('table.headers.role', 'Role')}
              </TableCell>
              <TableCell
                sx={{
                  width: '30%',
                  borderBottom: '1px solid #E9EAEB',
                  padding: '12px 24px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#717680',
                  lineHeight: '18px',
                  textAlign: 'left',
                  '&::after': {
                    display: 'none',
                  },
                }}
              >
                {tRole('table.headers.status', 'Status')}
              </TableCell>
              <TableCell
                sx={{
                  width: '20%',
                  borderBottom: '1px solid #E9EAEB',
                  padding: '12px 30px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#717680',
                  lineHeight: '18px',
                  textAlign: 'right',
                  '&::after': {
                    display: 'none',
                  },
                }}
              >
                {tRole('table.headers.access', 'Access')}
              </TableCell>
              <TableCell
                sx={{
                  width: '10%',
                  borderBottom: '1px solid #E9EAEB',
                  padding: '12px 24px',
                  textAlign: 'right',
                }}
              >
                {/* Empty header for actions column */}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} sx={{ textAlign: 'center', padding: '40px' }}>
                  <CircularProgress size={24} sx={{ color: '#F36F40' }} />
                  <Typography variant="body2" sx={{ mt: 2, color: '#717680' }}>
                    {tRole('table.messages.updating', 'Updating access...')}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : staffData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} sx={{ textAlign: 'center', padding: '40px' }}>
                  <PersonOff sx={{ fontSize: 48, color: '#A4A7AE', mb: 2 }} />
                  <Typography variant="body2" sx={{ color: '#717680', mb: 1 }}>
                    {tRole('table.messages.emptyTitle', 'No staff members found')}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#A4A7AE', fontSize: '14px' }}>
                    {tRole('table.messages.emptyHint', 'Try adjusting your search or filter criteria')}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              staffData.map(staff => (
                <TableRow
                  key={staff.id}
                  sx={{
                    '&:hover': {
                      backgroundColor: 'transparent',
                    },
                    '&:nth-of-type(even)': {
                      backgroundColor: staff.status === 'inactive' ? '#FAFAFA' : 'transparent',
                    },
                    '&:nth-of-type(odd)': {
                      backgroundColor: staff.status === 'inactive' ? '#FAFAFA' : 'transparent',
                    },
                  }}
                >
                  <TableCell
                    sx={{
                      width: 300,
                      height: 44,
                      maxHeight: '44px',
                      borderBottom: '1px solid #E9EAEB',
                      padding: '16px 8px 16px 24px',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      {staff.avatar ? (
                        <Avatar
                          src={staff.avatar}
                          alt={staff.name}
                          sx={{
                            width: 40,
                            height: 40,
                            border:
                              staff.status === 'inactive'
                                ? '1px solid #E9EAEB'
                                : '1px solid #FDEAD7',
                          }}
                        />
                      ) : (
                        <Avatar
                          sx={{
                            width: 40,
                            height: 40,
                            backgroundColor: getAvatarColor(staff.initials),
                            color: getAvatarTextColor(staff.initials),
                            fontSize: '16px',
                            fontWeight: 600,
                            border:
                              staff.status === 'inactive'
                                ? '1px solid #E9EAEB'
                                : '1px solid #FDEAD7',
                          }}
                        >
                          {staff.initials}
                        </Avatar>
                      )}
                      <Box>
                        <Typography
                          variant="body2"
                          sx={{
                            fontSize: '14px',
                            fontWeight: 500,
                            color: staff.status === 'inactive' ? '#717680' : '#181D27',
                            lineHeight: '20px',
                            marginBottom: '2px',
                          }}
                        >
                          {staff.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            fontSize: '14px',
                            fontWeight: 400,
                            color: staff.status === 'inactive' ? '#717680' : '#535862',
                            lineHeight: '20px',
                          }}
                        >
                          {staff.email}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell
                    sx={{
                      width: '10%',
                      borderBottom: '1px solid #E9EAEB',
                      padding: '16px 8px 16px 8px',
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        fontSize: '14px',
                        fontWeight: 500,
                        color: staff.status === 'inactive' ? '#717680' : '#181D27',
                        lineHeight: '20px',
                      }}
                    >
                      {staff.role}
                    </Typography>
                  </TableCell>
                  <TableCell
                    sx={{
                    width: '20%',
                      borderBottom: '1px solid #E9EAEB',
                      padding: '16px 24px',
                      textAlign: 'left',
                    }}
                  >
                    {getStatusChip(staff.status)}
                  </TableCell>
                  <TableCell
                    sx={{
                    width: '35%',
                    minWidth: 220,
                      borderBottom: '1px solid #E9EAEB',
                      padding: '16px 0',
                      textAlign: 'right',
                    }}
                  >
                    {getAccessButton(staff.access, staff.id, staff, staff.status === 'inactive')}
                  </TableCell>
                  <TableCell
                    sx={{
                      borderBottom: '1px solid #E9EAEB',
                      padding: '16px',
                      textAlign: 'right',
                    }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => handleEditAccess(staff)}
                      sx={{
                        padding: '6px',
                        borderRadius: '6px',
                        '&:hover': {
                          backgroundColor: 'rgba(0, 0, 0, 0.04)',
                        },
                      }}
                    >
                      <InfoOutlinedIcon
                        sx={{
                          fontSize: '16px',
                          color: staff.status === 'inactive' ? '#A4A7AE' : '#A4A7AE',
                        }}
                      />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      {pagination.total > 0 && (
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ color: '#717680', fontSize: '14px' }}>
            {tRole('table.messages.showing', 'Showing {{from}} to {{to}} of {{total}} results')
              .replace('{{from}}', pagination.from)
              .replace('{{to}}', pagination.to)
              .replace('{{total}}', pagination.total)}
          </Typography>

          <Stack spacing={2}>
            <Pagination
              count={pagination.last_page}
              page={pagination.current_page}
              onChange={handlePageChange}
              color="primary"
              size="medium"
              sx={{
                '& .MuiPaginationItem-root': {
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#535862',
                  border: '1px solid #E9EAEB',
                  borderRadius: '8px',
                  margin: '0 2px',
                  minWidth: '40px',
                  height: '40px',
                  '&:hover': {
                    backgroundColor: '#F5F5F5',
                    borderColor: '#D1D5DB',
                  },
                  '&.Mui-selected': {
                    backgroundColor: '#F36F40',
                    color: '#FFFFFF',
                    borderColor: '#F36F40',
                    '&:hover': {
                      backgroundColor: '#E55A2B',
                    },
                  },
                },
                '& .MuiPaginationItem-previousNext': {
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E9EAEB',
                  borderRadius: '8px',
                  '&:hover': {
                    backgroundColor: '#F5F5F5',
                    borderColor: '#D1D5DB',
                  },
                  '&:disabled': {
                    backgroundColor: '#F9FAFB',
                    borderColor: '#E9EAEB',
                    color: '#A4A7AE',
                  },
                },
              }}
            />
          </Stack>
        </Box>
      )}
    </Box>
  );
};

export default TableUserPermissions;
