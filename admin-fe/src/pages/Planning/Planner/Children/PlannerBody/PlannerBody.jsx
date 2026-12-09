import {
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Avatar,
  IconButton,
  CircularProgress,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { isEmpty, map, get } from 'lodash';
import { useSelector } from 'react-redux';
import PendingTherapistSVG from '../../PendingTherapistSVG';
import { cancelPlanner } from '../../../../../assets/images';
import { useEffect, useRef, useState } from 'react';
import ModalRosterWeek from '../../../../../components/Modal/ModalRosterWeek';
import StaffBookingContent from '../../../../../components/Modal/ModalContent/StaffBookingContent';
import { useDispatch } from 'react-redux';
import {
  fetchRosterData,
  setDataDetailForBookingAndTherapist,
  setDateDetail,
} from '../../../../../store/reducers/roster.reducer';
import moment from 'moment';
import { httpClient } from '../../../../../utils/settings';
import { Notification } from '../../../../../components';
import formatCurrency from '../../../../../utils/formatCurrency';
import { useNotification } from '../../../../../context/NotificationContext';
import { useLocation } from '../../../../../context/LocationContext';
import { usePermissions } from '../../../../../context/PermissionContext';

export default function PlannerBody({ selectedBrand }) {

  const dispatch = useDispatch();
  const { locations } = useLocation();
  const [openModalRosterWeek, setOpenModalRosterWeek] = useState(false);
  const [weeklyTargets, setWeeklyTargets] = useState({});
  const getWeeklyTarget = locationId => {
    return weeklyTargets[locationId] || 0;
  };

  const [contentModalRosterWeek, setContentModalRosterWeek] = useState(null);
  const notificationRef = useRef(null);
  // prettier-ignore
  const [expandedLocation, setExpandedLocation] = useState([]);
  const [loadedLocations, setLoadedLocations] = useState(new Set());
  const { startDate, endDate, rosterDataByLocation } = useSelector(state =>
    get(state, 'RosterReducer', {})
  );

  const { canView, canManage } = usePermissions();
  const canViews = canView('roster', 'roster-page')
  const registerTherapistRoster = canManage('roster', 'register')
  const removeTherapistRoster = canManage('roster', 'remove')

  const getLoadKey = (locationId, startDate) =>
    `${locationId}-${moment(startDate).format('YYYY-MM-DD')}`;

  const handleExpandAccordion = locationId => async (_event, isExpanded) => {
    if (isExpanded) {
      setExpandedLocation(prev => (Array.isArray(prev) ? [...prev, locationId] : [locationId]));
    } else {
      setExpandedLocation(prev =>
        Array.isArray(prev) ? prev.filter(id => id !== locationId) : []
      );
    }

    const loadKey = getLoadKey(locationId, startDate); // ✅ giờ mới dùng được
    if (isExpanded && !loadedLocations.has(loadKey)) {
      dispatch(
        fetchRosterData({
          startDate,
          endDate,
          location_id: locationId,
        })
      );
      // Fetch weekly target cho location này
      fetchWeeklyTarget(locationId);
      setLoadedLocations(prev => new Set([...prev, loadKey]));
    }
  };

  const fetchWeeklyTarget = async locationId => {
    try {
      const resTargets = await httpClient.get('/api/targets/weekly', {
        params: {
          location_id: locationId,
          week_start: startDate,
          week_end: endDate,
          is_planner: true,
        },
      });
      const targetAmount = resTargets.data?.weekly[0]?.target_amount || 0;
      setWeeklyTargets(prev => ({
        ...prev,
        [locationId]: targetAmount,
      }));
    } catch (error) {
      console.error('Error fetching weekly target:', error);
      setWeeklyTargets(prev => ({
        ...prev,
        [locationId]: 0,
      }));
    }
  };

  useEffect(() => {
    if (!expandedLocation || !Array.isArray(expandedLocation) || expandedLocation.length === 0)
      return;

    // Handle multiple expanded locations
    for (const locationId of expandedLocation) {
      const loadKey = getLoadKey(locationId, startDate);
      if (!loadedLocations.has(loadKey)) {
        dispatch(
          fetchRosterData({
            startDate,
            endDate,
            location_id: locationId,
          })
        );
        setLoadedLocations(prev => new Set([...prev, loadKey]));
      }
    }
  }, [startDate, endDate, expandedLocation]);

  const initializeLocations = async () => {
    if (!isEmpty(locations)) {
      // Mở tất cả location lần đầu
      const allLocationIds = locations.map(loc => loc.id);
      setExpandedLocation(allLocationIds);

      for (const locationId of allLocationIds) {
        const loadKey = getLoadKey(locationId, startDate);
        if (!loadedLocations.has(loadKey)) {
          dispatch(
            fetchRosterData({
              startDate,
              endDate,
              location_id: locationId,
            })
          );

          // Fetch weekly target cho location này
          await fetchWeeklyTarget(locationId);

          setLoadedLocations(prev => new Set([...prev, loadKey]));
        }
      }
    }
  };

  useEffect(() => {
    if (!selectedBrand) return;

    setLoadedLocations(new Set());
    initializeLocations(); // sử dụng locations từ context
  }, [startDate, endDate, selectedBrand, locations]);

  const renderStaffRow = (therapists = [], location_id, location_name, locationBusinessHours) => {
    console.log(therapists)
    return map(therapists, therapist => (
      <Box
        container
        key={get(therapist, 'therapist_id', '')}
        alignItems="center"
        borderTop={1}
        borderColor="#e0e0e0"
        sx={{
          bgcolor: '#fafafa',
          display: 'grid',
          gridTemplateColumns: '200px repeat(7, 1fr)', // Luôn hiển thị 7 cột
        }}
      >
        <Box
          pl={2}
          sx={{
            borderRight: '1px solid #e0e0e0',
            backgroundColor: therapist.color ? '#' + therapist.color : '#FF76B3',
            minHeight: '42px',
            display: 'flex',
            alignItems: 'center',
            height: '100%',
          }}
        >
          <Typography fontSize={14} fontWeight={600}>
            {get(therapist, 'therapist_name', '')}
          </Typography>
        </Box>
        {(() => {
          // Tạo tuần ISO đầy đủ (thứ 2 → chủ nhật)
          const start = moment(startDate);
          const currentMonth = start.month();
          const currentYear = start.year();
          const weekStart = start.clone().startOf('isoWeek');

          // Tạo 7 ngày từ thứ 2 đến chủ nhật
          const weekDays = [];
          const current = weekStart.clone();
          for (let i = 0; i < 7; i++) {
            weekDays.push(current.clone());
            current.add(1, 'day');
          }

          return map(weekDays, dayMoment => {
            const dayString = dayMoment.format('YYYY-MM-DD');
            const isCurrentMonth =
              dayMoment.month() === currentMonth && dayMoment.year() === currentYear;

            // Tìm schedule cho ngày này
            const schedule = therapist.schedules.find(s => s.date === dayString);

            // Nếu không thuộc tháng hiện tại hoặc không có schedule, hiển thị ô trống
            if (!isCurrentMonth || !schedule) {
              return (
                <Box
                  key={dayString}
                  sx={{
                    borderRight: '1px solid #e0e0e0',
                    minHeight: '42px',
                    opacity: isCurrentMonth ? 1 : 0.3,
                  }}
                />
              );
            }

            const checkDateOld = moment(schedule.date)
              .startOf('day')
              .isBefore(moment().startOf('day'));
            const checkEmptyBookingService = isEmpty(schedule.service_bookings);
            const dayName = moment(schedule.date).format('dddd');
            const dayBusiness = get(locationBusinessHours, dayName, {});
            const isBusinessOff = get(dayBusiness, 'status') === 'off';

            return schedule.hours.length === 0 || schedule.hours[0].status === 'on' ? (
              <Box key={schedule.date} sx={{ borderRight: '1px solid #e0e0e0' }}>
                <Box
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', mb: 2 }}
                />

                <Box
                  display="flex"
                  justifyContent="center"
                  sx={{
                    flexDirection: 'column',
                    alignItems: 'center',
                    // schedule có thuộc tính date có data mẫu là "YYYY-MM-DD" thực hiện kiểm tra nếu date cũ hơn ngày hiện tại thì set opacity là 0.5
                    opacity: checkDateOld || isBusinessOff ? 0.5 : 1,
                  }}
                >
                  <IconButton
                    sx={{
                      p: 0.5,
                    }}
                    disabled={checkDateOld || isBusinessOff}
                    onClick={() => {
                      if (!registerTherapistRoster && !removeTherapistRoster) return;
                      setOpenModalRosterWeek(true);
                      dispatch(
                        setDataDetailForBookingAndTherapist({
                          bookingScheduleDetail: schedule,
                          therapistDetail: therapist,
                        })
                      );
                      dispatch(setDateDetail(schedule.date));
                      setContentModalRosterWeek(
                        <StaffBookingContent
                          notificationRef={notificationRef}
                          timeFrom={schedule.date}
                          location_id={location_id}
                          location_name={location_name}
                          business_hours={locationBusinessHours}
                          handleCloseModal={() => setOpenModalRosterWeek(false)}
                        />
                      );
                    }}
                  >
                    {schedule?.hours.length === 0 ? (
                      <PendingTherapistSVG />
                    ) : (
                      <Avatar
                        sx={{
                          width: 24,
                          height: 24,
                          fontSize: 12,
                          bgcolor: therapist.color ? '#' + therapist.color : '#FF76B3',
                          color: 'black',
                          fontWeight: 700,
                        }}
                      >
                        {get(therapist, 'therapist_name', '').charAt(0)}
                      </Avatar>
                    )}
                  </IconButton>
                  <Box
                    sx={{
                      width: '100%',
                      height: 8,
                      backgroundColor: '#AEAEB2',
                      position: 'relative',
                    }}
                  >
                    {!checkEmptyBookingService && (
                      <Box
                        sx={{
                          height: '100%',
                          width: '20%',
                          backgroundColor: therapist.color ? '#' + therapist.color : '#FF76B3',
                        }}
                      />
                    )}
                  </Box>
                </Box>
              </Box>
            ) : (
              <Box
                onClick={() => {
                  if (!checkDateOld && !isBusinessOff) {
                    setOpenModalRosterWeek(true);
                    dispatch(
                      setDataDetailForBookingAndTherapist({
                        bookingScheduleDetail: schedule,
                        therapistDetail: therapist,
                      })
                    );
                    dispatch(setDateDetail(schedule.date));
                    setContentModalRosterWeek(
                      <StaffBookingContent
                        timeFrom={schedule.date}
                        location_id={location_id}
                        location_name={location_name}
                        business_hours={locationBusinessHours}
                        handleCloseModal={() => setOpenModalRosterWeek(false)}
                        disabledCancelSchedule={false}
                      />
                    );
                  }
                }}
                sx={{
                  borderRight: '1px solid #e0e0e0',
                  backgroundImage: `url(${cancelPlanner})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  height: '100%',
                  opacity: checkDateOld || isBusinessOff ? 0.5 : 1,
                }}
              />
            );
          });
        })()}
      </Box>
    ));
  };

  const renderDayRows = data => {
    if (!startDate || !endDate) return null;

    const start = moment(startDate);
    const end = moment(endDate);

    // Xác định tháng hiện tại từ startDate
    const currentMonth = start.month();
    const currentYear = start.year();

    // Tạo tuần ISO đầy đủ (thứ 2 → chủ nhật)
    const weekStart = start.clone().startOf('isoWeek');
    const daysArray = [];
    const current = weekStart.clone();

    // Tạo 7 ngày từ thứ 2 đến chủ nhật
    for (let i = 0; i < 7; i++) {
      daysArray.push(current.clone());
      current.add(1, 'day');
    }

    return map(daysArray, dayKey => {
      const isCurrentMonth = dayKey.month() === currentMonth && dayKey.year() === currentYear;

      // Chỉ tính toán earning cho ngày thuộc tháng hiện tại
      const totalEarning = isCurrentMonth
        ? data?.therapists?.reduce((acc, therapist) => {
          const schedule = therapist.schedules.find(
            schedule => schedule.date === moment(dayKey).format('YYYY-MM-DD')
          );
          // duyệt mảng service_bookings  và tính tôtnr số tiền nằm trong thuộc tính price, lưu ý price đang là định dạng decimal vd "995.00" thì tính toán rồi làm tròn lên
          const totalPrice = schedule?.service_bookings.reduce((acc, serviceBooking) => {
            // kiểm tra nếu status_request là reject thì không tính vào
            if (
              serviceBooking.status_request === 'Rejected' ||
              serviceBooking.status_request === 'Expired'
            ) {
              return acc;
            }
            return acc + Number(serviceBooking.subtotal_after_discount);
          }, 0);
          return acc + totalPrice;
        }, 0)
        : 0;

      return (
        <Box
          key={dayKey}
          sx={{
            borderRight: '1px solid #e0e0e0',
            textAlign: 'center',
            minHeight: '34px',
            opacity: isCurrentMonth ? 1 : 0.3, // Disable ngày không thuộc tháng hiện tại
          }}
        >
          <Typography fontSize={13} fontWeight={600}>
            {isCurrentMonth ? formatCurrency(Number(totalEarning)) : ''}
          </Typography>
          <Box sx={{ mt: 0.5, height: 10, backgroundColor: '#AEAEB2', position: 'relative' }}>
            {isCurrentMonth && (
              <Box
                sx={{
                  height: '100%',
                  width: `${(() => {
                    const weeklyTarget = getWeeklyTarget(data.location_id);
                    const dailyTarget = weeklyTarget / 7;
                    const progress =
                      dailyTarget > 0 ? Math.min((totalEarning / dailyTarget) * 100, 100) : 0;
                    return `${progress}%`;
                  })()}`,
                  backgroundColor: '#C5FE1A',
                }}
              />
            )}
          </Box>
        </Box>
      );
    });
  };


  const renderAccordionStaff = () =>
    map(locations, location => {
      const locationId = get(location, 'id');
      const locationName = get(location, 'name');
      const data = get(rosterDataByLocation, locationId, null); // Phải có trong RosterReducer
      const therapists = get(data, 'therapists', []);
      const locationBusinessHours = get(location, 'business_hours', {});

      return (
        <Accordion
          key={locationId}
          expanded={Array.isArray(expandedLocation) && expandedLocation.includes(locationId)}
          onChange={handleExpandAccordion(locationId)}
          elevation={0}
          sx={{ border: '1px solid #e0e0e0', borderRadius: 2, mb: 2 }}
        >
          <AccordionSummary
            sx={{
              maxHeight: '50px',
              backgroundColor: '#E5E5EA',
              flexDirection: 'row-reverse',
              alignItems: 'center',
            }}
            expandIcon={<ExpandMoreIcon />}
          >
            <Box display="flex" alignItems="center" width="100%">
              <Box width={150} fontWeight="bold" sx={{ paddingLeft: '15px' }}>
                <Typography fontSize={16} fontWeight={700}>
                  {locationName}
                </Typography>
              </Box>
              <Box
                flexGrow={1}
                ml={2}
                position="relative"
                height={30}
                borderRadius={15}
                bgcolor="grey.400"
              >
                <Box
                  position="absolute"
                  left={0}
                  top={0}
                  height="100%"
                  width={`${(() => {
                    const weeklyTarget = getWeeklyTarget(locationId);

                    // Tính tổng earnings của tất cả therapists trong location này
                    const totalEarningForLocation = therapists.reduce((acc, therapist) => {
                      // Tính tổng earnings từ tất cả schedules của therapist
                      const therapistTotal = therapist.schedules?.reduce(
                        (scheduleAcc, schedule) => {
                          const scheduleTotal = schedule.service_bookings?.reduce(
                            (bookingAcc, serviceBooking) => {
                              if (
                                serviceBooking.status_request === 'Rejected' ||
                                serviceBooking.status_request === 'Expired'
                              ) {
                                return bookingAcc;
                              }
                              return bookingAcc + Number(serviceBooking.subtotal_after_discount);
                            },
                            0
                          );
                          return scheduleAcc + (scheduleTotal || 0);
                        },
                        0
                      );
                      return acc + (therapistTotal || 0);
                    }, 0);

                    const progress =
                      weeklyTarget > 0
                        ? Math.min((totalEarningForLocation / weeklyTarget) * 100, 100)
                        : 0;
                    return `${progress}%`;
                  })()}`}
                  bgcolor="#C5FE1A"
                  borderRadius={15}
                />
                <Typography
                  position="absolute"
                  left="50%"
                  top="50%"
                  style={{ transform: 'translate(-50%, -50%)', fontWeight: 'bold', fontSize: 14 }}
                >
                  {(() => {
                    const weeklyTarget = getWeeklyTarget(locationId);

                    // Tính tổng earnings của tất cả therapists trong location này
                    const totalEarningForLocation = therapists.reduce((acc, therapist) => {
                      // Tính tổng earnings từ tất cả schedules của therapist
                      const therapistTotal = therapist.schedules?.reduce(
                        (scheduleAcc, schedule) => {
                          const scheduleTotal = schedule.service_bookings?.reduce(
                            (bookingAcc, serviceBooking) => {
                              if (
                                serviceBooking.status_request === 'Rejected' ||
                                serviceBooking.status_request === 'Expired'
                              ) {
                                return bookingAcc;
                              }
                              return bookingAcc + Number(serviceBooking.subtotal_after_discount);
                            },
                            0
                          );
                          return scheduleAcc + (scheduleTotal || 0);
                        },
                        0
                      );
                      return acc + (therapistTotal || 0);
                    }, 0);

                    return `${formatCurrency(Number(totalEarningForLocation))}/${formatCurrency(Number(weeklyTarget))}`;
                  })()}
                </Typography>
              </Box>
            </Box>
          </AccordionSummary>

          <AccordionDetails sx={{ padding: 0 }}>
            {!data ? (
              <Box p={2}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <>
                {/* Header */}
                <Box
                  container
                  alignItems="center"
                  sx={{
                    bgcolor: '#fff',
                    borderTop: '1px solid #e0e0e0',
                    display: 'grid',
                    gridTemplateColumns: '200px repeat(7, 1fr)', // Luôn hiển thị 7 cột
                  }}
                >
                  <Box sx={{ borderRight: '1px solid #e0e0e0', pl: 2 }}>
                    <Typography fontSize={14} fontWeight={600} sx={{ visibility: 'hidden' }}>
                      Revenue
                    </Typography>
                  </Box>
                  {renderDayRows(data)}
                </Box>

                {/* Staff rows */}
                {renderStaffRow(therapists, locationId, locationName, locationBusinessHours)}
              </>
            )}
          </AccordionDetails>
        </Accordion>
      );
    });

  return (
    <Box>
      {canViews && renderAccordionStaff()}
      <ModalRosterWeek open={openModalRosterWeek} handleClose={() => setOpenModalRosterWeek(false)}>
        {contentModalRosterWeek}
      </ModalRosterWeek>
      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => { }}
        message=""
        severity="info"
      />
    </Box>
  );
}
