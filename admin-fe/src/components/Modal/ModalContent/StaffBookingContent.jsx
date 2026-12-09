import { Box, IconButton, Button, Typography, CircularProgress } from '@mui/material';
import React, { useRef, useState } from 'react';
import PersonIcon from '@mui/icons-material/Person';
import editPenIcon from '../../../assets/icon/edit-pen.png';
import RosterServices from '../../../services/Rosters.services';
import { useDispatch } from 'react-redux';
import { fetchRosterData } from '../../../store/reducers/roster.reducer';
import { useSelector } from 'react-redux';
import { get } from 'lodash';
import moment from 'moment';
import LocationServices from '../../../services/Location.services';
import { TherapistServices } from '../../../services';
import LoadingSpinner from '../../LoadingSpinner/LoadingSpinner';
import { usePermissions } from '../../../context/PermissionContext';

const styleButton = {
  backgroundColor: 'orange.main',
  color: 'white',
  padding: '6px 25px',
  borderRadius: '10px',
  fontWeight: '600',
  fontSize: '16px',
  minWidth: '120px',
  boxShadow: '0px 1px 2px 1px rgba(7, 71, 163, 0.08)',
  '&:hover': {
    backgroundColor: 'orange.main',
  },
};

const StaffBookingContent = ({
  timeFrom,
  timeTo,
  location_id,
  location_name,
  handleCloseModal,
  notificationRef,
  business_hours,
  // disabledCancelSchedule = true,
}) => {
  const {
    bookingScheduleDetail,
    therapistDetail: therapist,
    startDate,
    endDate,
  } = useSelector(state => get(state, 'RosterReducer', {}));
  const { canManage } = usePermissions()
  const registerTherapistRoster = canManage('roster', 'register')
  const removeTherapistRoster = canManage('roster', 'remove')
  const dispatch = useDispatch();
  const currentDay = moment(timeFrom).format('dddd');
  const currentDayData = business_hours?.[currentDay];
  const hours = get(currentDayData, 'hours', []);

  // State để disable nút khi đang gọi API
  const [isLoading, setIsLoading] = useState(false);

  // Guard: block if therapist has busy slots same day at another location
  const checkHasBookingAtOtherLocation = async () => {
    try {
      const response = await TherapistServices.getTimeSlotByTherapistId(therapist.therapist_id);
      const busySlots = Array.isArray(response) ? response : get(response, 'busy_slots', []);

      const targetDate = moment(timeFrom).format('YYYY-MM-DD');
      const diffLocationSlot = busySlots.find(slot => {
        const slotDate = moment(slot.from).format('YYYY-MM-DD');
        return slotDate === targetDate && String(slot.location_id) !== String(location_id);
      });

      if (diffLocationSlot) {
        return { blocked: true, locationName: diffLocationSlot?.location_name };
      }
      return { blocked: false };
    } catch (_e) {
      return { blocked: false };
    }
  };

  // set update therapist from schedule
  const updateTherapistFromSchedule = (status, statusStaff, action) => {
    if (hours?.length > 0) {
      const [fromTime, toTime] = hours.split('-').map(time => time.trim());
      RosterServices.setAvailabilityTimeByDate(therapist.therapist_id, {
        date: timeFrom,
        working_type: therapist.working_type,
        location_id: location_id,
        location_name: location_name,
        hours:
          status === 'pending'
            ? []
            : [
              {
                // change timeFrom from "2025-04-18" to "2025-04-18 09:00:00"
                from: timeFrom + ` ${moment(fromTime, 'hh:mm A').format('HH:mm:ss')}`,
                to: timeFrom + ` ${moment(toTime, 'hh:mm A').format('HH:mm:ss')}`,
                status: status,
              },
            ],
      })
        .then(res => {
          if (res.data.data.status_code === 200) {
            if (notificationRef.current) {
              notificationRef.current.showNotification(res.data.data.message, 'success');
            }
            if (status === 'pending') {
              const service_booking_ids = bookingScheduleDetail.service_bookings.map(
                item => item.service_booking_id
              );
              RosterServices.updateListServiceBookingRoster({
                service_booking_ids,
              });
            }
            handleCloseModal();

            // Force refresh toàn bộ planner
            const refreshAllPlannerData = async () => {
              try {
                // Lấy lại tất cả locations
                const locations = await LocationServices.getAllLocations();

                // Refresh tất cả locations trong planner
                if (locations && locations.length > 0) {
                  for (const location of locations) {
                    dispatch(
                      fetchRosterData({
                        startDate: startDate,
                        endDate: endDate,
                        location_id: location.id,
                      })
                    );
                  }
                }

                // Refresh location hiện tại một lần nữa để đảm bảo
                dispatch(
                  fetchRosterData({
                    startDate: startDate,
                    endDate: endDate,
                    location_id: location_id,
                  })
                );
              } catch (error) {
                console.error('Error refreshing planner data:', error);
              }
            };

            // Thực hiện refresh sau khi modal đã đóng
            setTimeout(refreshAllPlannerData, 200);
          } else {
            if (notificationRef.current) {
              notificationRef.current.showNotification(res.data.data.message, 'error');
            }
            setIsLoading(false);
          }
        })
        .catch(err => {
          console.log(err);
          setIsLoading(false);
        });
    } else {
      if (notificationRef.current) {
        notificationRef.current.showNotification(
          'Today of business hours is not available',
          'error'
        );
      }
      setIsLoading(false);
    }
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          backgroundColor: '#' + therapist.color,
          padding: '10px',
          borderRadius: '12px',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <Box
            sx={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              backgroundColor: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PersonIcon sx={{ fontSize: 14 }} />
          </Box>
          <Typography
            variant="h5"
            component="h4"
            sx={{
              fontSize: '14px',
            }}
          >
            {therapist.therapist_name}
          </Typography>
          <Typography
            variant="body1"
            component="p"
            sx={{
              fontSize: '12px',
            }}
          >
            {timeFrom} - {timeTo}
          </Typography>
        </Box>
        <IconButton>
          <img width={20} height={20} src={editPenIcon} alt="edit-pen" />
        </IconButton>
      </Box>
      <Box>
        <Typography
          variant="caption"
          component="p"
          sx={{
            fontSize: '12px',
            textAlign: 'center',
            fontStyle: 'italic',
            margin: '30px 0',
          }}
        >
          No booking
        </Typography>
      </Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '15px',
        }}
      >
        <>
          {/* Chỉ hiển thị nút Register khi có quyền registerTherapistRoster */}
          {bookingScheduleDetail?.hours[0]?.status !== 'on' && registerTherapistRoster && (
            <Button
              onClick={async () => {
                // Disable nút khi bắt đầu xử lý
                setIsLoading(true);

                try {
                  const status = 'on';
                  const statusStaff = bookingScheduleDetail?.status;
                  const action = 'register';

                  // Block register at this location if therapist has bookings at another location the same day
                  const { blocked, locationName } = await checkHasBookingAtOtherLocation();

                  if (blocked) {
                    if (notificationRef?.current) {
                      notificationRef.current.showNotification(
                        `Therapist already has bookings on ${timeFrom} at another location (${locationName}). Cannot change location.`,
                        'error'
                      );
                    }
                    setIsLoading(false);
                    return;
                  }

                  updateTherapistFromSchedule(status, statusStaff, action);
                } catch (error) {
                  console.error('Error in register button click:', error);
                  setIsLoading(false);
                }
              }}
              disabled={isLoading}
              variant="contained"
              sx={styleButton}
            >
              {isLoading ? <LoadingSpinner size="small" /> : 'Register'}
            </Button>
          )}

          {/* Chỉ hiển thị nút Remove khi có quyền removeTherapistRoster */}
          {bookingScheduleDetail?.hours[0]?.status === 'on' && removeTherapistRoster && (
            <Button
              onClick={async () => {
                // Disable nút khi bắt đầu xử lý
                setIsLoading(true);

                try {
                  const status = 'pending';
                  const statusStaff = bookingScheduleDetail?.status;
                  const action = 'remove';

                  // Block remove (set pending) at current location if there are bookings here
                  const hasBookingsHere =
                    Array.isArray(bookingScheduleDetail?.service_bookings) &&
                    bookingScheduleDetail.service_bookings.length > 0;
                  if (hasBookingsHere) {
                    if (notificationRef?.current) {
                      notificationRef.current.showNotification(
                        'Cannot remove availability because there are bookings at this location on this day.',
                        'error'
                      );
                    }
                    setIsLoading(false);
                    return;
                  }

                  updateTherapistFromSchedule(status, statusStaff, action);
                } catch (error) {
                  console.error('Error in remove button click:', error);
                  setIsLoading(false);
                }
              }}
              disabled={isLoading}
              variant="contained"
              sx={styleButton}
            >
              {isLoading ? <LoadingSpinner size="small" /> : 'Remove'}
            </Button>
          )}
        </>
      </Box>
    </>
  );
};

export default StaffBookingContent;
