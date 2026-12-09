import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTitle } from '../../hooks';
import { Calendar, Views, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import {
  Paper,
  Grid2 as Grid,
  Stack,
  TextField,
  MenuItem,
  Box,
  Avatar,
  Typography,
} from '@mui/material';
import { commonSettings } from '../../utils/settings';
import { GlobalStyle, BorderLinearProgress } from './GlobalStyle';
import { GlobalStyles } from '@mui/material';
import { LoadingSpinner } from '../../components';
import BadgeStatusRequestIcon from '../../components/Badge/BadgeStatusRequestIcon';
import ModalAddBookingSlot from '../../components/Modal/ModalAddBookingSlot/ModalAddBookingSlot';
import ModalServiceBookingDetail from '../../components/Modal/ModalServiceBookingDetail/ModalServiceBookingDetail';
import moment from 'moment';
import { find, flatMap, get, isEmpty, keyBy, map, split, trim } from 'lodash';
import { enUS } from 'date-fns/locale';
import { RosterServices, TherapistServices } from '../../services';
import {
  getAppointmentTime,
  setChooseDay,
  setListServiceBooking,
  setLocationBooking,
  setTabIndexAddBookingSlot,
  setSelectedTimeSlots,
  setSelectedTherapistRoster,
} from '../../store/reducers/booking.reducer';
import { getDisabledDatesOnly } from '../../helpers/DayTime';
import { setListTherapist } from '../../store/reducers/roster.reducer';
import { getBookingId, getServiceBookingId } from '../../store/reducers/serviceBooking.reducer';
import { httpClient } from '../../utils/settings';
import { colorStatusRequest } from '../../utils/colorStatusRequest';
import formatCurrency from '../../utils/formatCurrency';
import SelectCalendar from '../../components/SelectDate/SelectCalendar';
import { useTenant } from '../../context/TenantContext';
import { useLocation } from '../../context/LocationContext';
import { useNotification } from '../../context/NotificationContext';
import { Calendar as CalendarIcon } from 'feather-icons-react';
import { Clock } from 'feather-icons-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { usePermissions } from '../../context/PermissionContext';
import CardCalendar from '../../components/Card/CardCalendar';

const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
});

const statusRequestsNoti = [
  {
    status: 'Pending',
    title: 'Paid, awaiting confirmation',
    isTherapist: false,
  },
  {
    status: 'Approved',
    title: 'Schedule confirmed',
    isTherapist: true,
  },
  {
    status: 'InService',
    title: 'Currently serving customer',
    isTherapist: true,
  },
  {
    status: 'Completed',
    title: 'Service completed, pending payment',
    isTherapist: true,
  },
  {
    status: 'Done',
    title: 'Done, payment received',
    isTherapist: true,
  },
];

export default function RosterCalendar() {
  useTitle('Calendar');
  const { userProfile } = useSelector(state => state.UserReducer);
  const { canManage, canView } = usePermissions();
  const canCreate = canManage('booking', 'create');
  const canAssignOnly = canView('booking', 'assigned_only');
  const { tenantId } = useTenant();
  const { locations, handleChangeLocation, location, locationId } = useLocation();
  const dispatch = useDispatch();
  const { bookingId } = useSelector(state => state.ServiceBookingReducer);
  const { listTherapist } = useSelector(state => state.RosterReducer);
  const [isLoading, setIsLoading] = useState(false);
  const [bookingData, setbookingData] = useState(null);
  const [rosters, setRosters] = useState([]);
  const [events, setEvents] = useState([]);
  console.log(events)
  const [resources, setResources] = useState([]);
  const [confirmDrawer, setConfirmDrawer] = useState(false);
  const [weeklyTarget, setWeeklyTarget] = useState(0);
  const [openModalAddBookingSlot, setOpenModalAddBookingSlot] = useState(false);
  const [weeklyRevenue, setWeeklyRevenue] = useState(0);
  const { notification } = useNotification();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const setToday = () => {
    const today = moment();
    const formattedToday = today.format('YYYY-MM-DD');
    setDateSelected(formattedToday);
    setSearchParams({ dateselect: today.format('DD-MM-YYYY') });
    setCalendarDate(moment(today).toDate());
  };

  useEffect(() => {
    const dateParam = searchParams.get('dateselect');
    if (dateParam) {
      const parsedDate = moment(dateParam, 'DD-MM-YYYY');
      if (parsedDate.isValid()) {
        setDateSelected(parsedDate.format('YYYY-MM-DD'));
        setCalendarDate(moment(parsedDate).toDate());
      } else {
        setToday();
      }
    } else {
      setToday();
    }
  }, [searchParams]);

  useEffect(() => {
    const locationParam = searchParams.get('locationId');

    if (locationParam && locations?.length > 0) {
      handleChangeLocation(locationParam);
    }
  }, [searchParams, locations]);

  const [rangeTimeCalendar, setRangeTimeCalendar] = useState({
    min: new Date(0, 0, 0, 7, 0),
    max: new Date(0, 0, 0, 23, 0),
  });
  const [dateSelected, setDateSelected] = useState(moment(new Date()).format('YYYY-MM-DD'));
  const [calendarDate, setCalendarDate] = useState(new Date());

  const fetchWeeklyRevenueAndTarget = async () => {
    try {
      const date = moment(dateSelected);
      const year = date.year();
      const month = date.month() + 1;
      const resTargetsMonthly = await httpClient.get('/api/targets/monthly', {
        params: {
          location_id: locationId,
          year,
        },
      });
      const monthlyTargets = resTargetsMonthly.data?.monthly || [];
      const currentMonthTarget = monthlyTargets.find(t => t.month === month && t.year === year);
      const daysInMonth = date.daysInMonth();
      const dailyTarget = currentMonthTarget?.target_amount
        ? Number.parseFloat(currentMonthTarget.target_amount) / daysInMonth
        : 0;
      setWeeklyTarget(dailyTarget);
    } catch (error) {
      setWeeklyTarget(0);
    }
  };

  useEffect(() => {
    if (locationId && dateSelected) {
      fetchWeeklyRevenueAndTarget();
    }
  }, [locationId, dateSelected]);

  const handleGetAllTherapist = async () => {
    try {
      setIsLoading(true);
      const res = await TherapistServices.getListTherapist(locationId, dateSelected);
      console.log(res)
      if (!res) {
        console.error('Failed to fetch therapist list');
        return;
      }
      const dataTherapistObject = keyBy(res, 'id');
      const dayOff = getDisabledDatesOnly(dataTherapistObject);
      commonSettings.setStorage('dayOff', dayOff);
      dispatch(setListTherapist(dataTherapistObject));
    } catch (error) {
      console.error('Error fetching therapist list:', error);
      notification('Failed to load therapist list', 'error');
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    if (locationId) {
      handleGetAllTherapist();
    }
  }, [locationId, dateSelected]);

  // Update rangeTimeCalendar when location or dateSelected changes
  useEffect(() => {
    if (!location?.business_hours) return;

    const currentDay = moment(dateSelected).format('dddd');
    const currentDayData = location.business_hours[currentDay];
    const hours = get(currentDayData, 'hours');

    if (!hours || get(currentDayData, 'status') === 'off') {
      setRangeTimeCalendar({
        min: new Date(0, 0, 0, 6, 0),
        max: new Date(0, 0, 0, 18, 0),
      });
    } else {
      const [startStr, endStr] = map(split(hours, ' - '), s => trim(s));

      const mStart = moment(startStr, 'hh:mm A');
      const mEnd = moment(endStr, 'hh:mm A');

      const startDate = new Date(0, 0, 0, mStart.hour(), mStart.minute());
      // const endDate = new Date(0, 0, 0, mEnd.hour(), mEnd.minute());
      const endDate = moment(mEnd).add(1, 'minute').toDate();
      setRangeTimeCalendar({
        min: startDate,
        max: endDate,
      });
    }
  }, [location, dateSelected]);

  // Dispatch location booking to Redux when location changes
  useEffect(() => {
    if (location?.id) {
      const data = {
        label: get(location, 'name'),
        value: get(location, 'id'),
      };
      dispatch(setLocationBooking(data));
    }
  }, [location, dispatch]);

  useEffect(() => {

    if (!isEmpty(locationId) && !isLoading && dateSelected) {
      console.log('first')
      getListRoster('default');
    }
  }, [confirmDrawer.open, locationId, dateSelected, tenantId, isLoading]);

  const getListRoster = async staffId => {
    try {
      const rosterData = await RosterServices.getListRoster2(
        locationId,
        dateSelected,
        staffId !== 'default' ? staffId : undefined
      );
      const getDataBookingTherapist = await RosterServices.getServiceBookingForTherapist(
        locationId,
        dateSelected
      );
      const therapistBookingMap = keyBy(getDataBookingTherapist.data.data.data.data, 'id');
      const mergedRosterData = rosterData.map(roster => {
        const therapistBooking = therapistBookingMap[roster.employee_id];

        return {
          ...roster,
          // Ưu tiên lấy availabilities từ getDataBookingTherapist nếu có
          availability: therapistBooking?.availabilities || roster.availability,
          // Lấy service_bookings từ getDataBookingTherapist
          service_bookings: therapistBooking?.service_bookings || [],
          // Nếu muốn giữ lại các trường khác từ therapistBooking, có thể spread thêm ở đây
          // ...therapistBooking
        };
      });
      // map data của getDataBookingTherapist vào rosterData
      if (!isEmpty(mergedRosterData)) {
        setRosters(mergedRosterData);
      } else {
        setRosters([]);
      }
    } catch (error) {
      console.error(error);
      setRosters([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isEmpty(rosters)) {
      setEvents([]);
      setResources([]);
      return;
    }

    if (!listTherapist || isEmpty(listTherapist)) {
      return;
    }

    let totalRevenue = 0;
    const formattedRosters = map(rosters, employee => {
      const caculateRevenue = employee.service_bookings.reduce((acc, booking) => {
        if (
          ['Rejected', 'WaitingPayment', 'Undentified', 'Expired'].includes(booking.status_request)
        ) {
          return acc;
        }
        return acc + Number(booking.subtotal_after_discount || 0);
      }, 0);
      totalRevenue += caculateRevenue;

      // Lấy danh sách booking gốc
      const bookings = get(employee, 'service_bookings', []);
      // Nếu là therapist thì chỉ lấy booking có status_request hợp lệ

      // KhaiDo: check role therapist
      // if (roles.includes('therapist')) {
      //   bookings = bookings.filter(b =>
      //     ['Approved', 'InService', 'Completed', 'Done'].includes(b.status_request)
      //   );
      // }

      return {
        employee_id: get(employee, 'employee_id', ''),
        name: [get(employee, 'first_name', ''), get(employee, 'last_name', '')]
          .filter(val => val && val !== 'null')
          .join(' '),
        revenue: get(employee, 'total_revenue', ''),
        location: get(employee, 'location_name', ''),
        service_bookings: map(bookings, booking => ({
          ...booking,
          id: get(booking, 'id', ''),
          customer: `${get(booking.booking, 'first_name', '')} ${get(booking.booking, 'last_name', '')}`,
          service: get(booking.service, 'name', ''),
          start: new Date(get(booking, 'from_time').replace(/Z$/, '')),
          end: new Date(get(booking, 'to_time').replace(/Z$/, '')),
          price: get(booking, 'price'),
        })),
        therapist_revenue: caculateRevenue,
      };
    });

    setWeeklyRevenue(totalRevenue);

    // Filter and sort: only include therapists who have valid working hours
    const sortedRosters = formattedRosters.filter(employee => {
      if (!listTherapist) return false;

      const informationTherapist = listTherapist[employee?.employee_id];
      const availability = informationTherapist?.availability?.find(
        item => item.date === dateSelected
      );

      const getTimeEmployeeWork = availability?.hours?.[0];

      // Only include therapists who have working hours and are not cancelled
      return getTimeEmployeeWork && getTimeEmployeeWork.status !== 'cancel';
    });

    const getLocation = find(locations, { id: locationId });
    const getDay = moment(dateSelected).format('dddd');

    if (listTherapist) {
      for (const employee of sortedRosters) {
        const informationTherapist = listTherapist[employee?.employee_id];
        const availability = informationTherapist?.availability?.find(
          item => item.date === dateSelected
        );

        const getTimeEmployeeWork = availability?.hours[0];

        const locationBusinessHours = getLocation?.business_hours[getDay];

        if (!locationBusinessHours?.hours || locationBusinessHours?.status === 'off') {
          // Skip this iteration if business hours are not available
        } else {
          const getTimeLocationFrom = moment(
            locationBusinessHours.hours.split(' - ')[0],
            'hh:mm A'
          ).format('HH:mm');
          const getTimeLocationTo = moment(
            locationBusinessHours.hours.split(' - ')[1],
            'hh:mm A'
          ).format('HH:mm');

          if (getTimeEmployeeWork?.status === 'cancel') {
            employee.service_bookings.push({
              id: 'cancel',
              customer: '',
              service: '',
              start: moment(`${dateSelected} ${getTimeLocationFrom}`).toDate(),
              end: moment(`${dateSelected} ${getTimeLocationTo}`).toDate(),
              price: '',
            });
          } else if (!getTimeEmployeeWork) {
            employee.service_bookings.push({
              id: 'cancel',
              customer: '',
              service: '',
              start: moment(`${dateSelected} ${getTimeLocationFrom}`).toDate(),
              end: moment(`${dateSelected} ${getTimeLocationTo}`).toDate(),
              price: '',
            });
          }
        }
      }

      const formattedEvents = flatMap(sortedRosters, employee =>
        map(get(employee, 'service_bookings', []), (booking, index) => {
          // const { booking: bookingData } = booking
          return {
            index: index,
            id: get(booking, 'id', ''),
            nameCustomer: get(booking, 'customer', ''),
            service: get(booking, 'service', ''),
            start: new Date(get(booking, 'start')),
            end: new Date(get(booking, 'end')),
            resourceId: get(employee, 'employee_id'),
            status: booking.id === 'cancel' ? 'cancel' : get(booking, 'status_request', 'Pending'),
            service_bookings: booking,
          };
        })
      );

      const formattedResources = map(sortedRosters, employee => {
        console.log(sortedRosters)
        return {
          resourceId: get(employee, 'employee_id', ''),
          title: (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, padding: '12px 8px' }}>
              <Avatar sx={{ width: 30, height: 30, fontSize: 14 }}>
                {get(employee, 'name', '').charAt(0)}
              </Avatar>
              <Box textAlign={'left'}>
                <Typography fontWeight={700} fontSize={12} lineHeight={'18px'}>
                  {get(employee, 'name', '')}
                </Typography>
                <Typography fontWeight={400} fontSize={12} lineHeight={'18px'}>
                  {formatCurrency(Number(get(employee, 'therapist_revenue', '')))}
                </Typography>
              </Box>
            </Box>
          ),
        };
      });

      setEvents(formattedEvents);
      setResources(formattedResources);
    }
  }, [rosters, locationId, listTherapist]);

  const toggleDrawer = (open, booking) => {
    setConfirmDrawer({ open, booking });
  };

  const handleGetDetailBooking = async service_bookings => {
    try {
      if (!bookingId) {
        const response = await RosterServices.getDetailBooking(service_bookings?.booking_id);
        setbookingData({ ...response } || null);
      } else {
        const response = await RosterServices.getDetailBooking(bookingId);
        setbookingData({ ...response } || null);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleSelectSlot = useCallback(
    ({ start, resourceId }) => {
      if (canCreate) {
        dispatch(setSelectedTherapistRoster(resourceId));
        // Check nếu ngày quá khứ thì return và hiện thông báo
        const today = moment().format('YYYY-MM-DD');
        const selectedDate = moment(start).format('YYYY-MM-DD');

        if (selectedDate < today) {
          notification({
            message: 'You cannot create booking in the past',
            severity: 'error',
          });
          return;
        }

        setOpenModalAddBookingSlot(true);
        const chooseDay = moment(start).format('YYYY-MM-DD');
        const appointmentTime = moment(start).format('YYYY-MM-DD HH:mm:ss');
        dispatch(setChooseDay(chooseDay));
        dispatch(getAppointmentTime(appointmentTime));
      } else {
        notification({
          message: "You don't have permission to do that",
          severity: 'error',
        });
      }
    },
    [dispatch]
  );

  return (
    <>
      <GlobalStyles
        styles={{
          '@media (max-width:600px)': {
            '.rbc-toolbar': { flexDirection: 'column', gap: 4, padding: '4px 0' },
            '.rbc-toolbar button': {
              fontSize: 12,
              padding: '4px 8px',
              minWidth: 32,
              minHeight: 28,
              margin: '0 2px',
            },
            '.rbc-toolbar-label': { fontSize: 13, padding: '2px 0' },
            '.rbc-btn-group': { gap: 2 },
          },
        }}
      />
      <GlobalStyle />
      <Stack direction="row" spacing={2} mb={4}>
        <TextField
          label="View Type"
          variant="outlined"
          select
          value="calendar"
          onChange={e => {
            if (e.target.value === 'month') {
              navigate('/roster-month');
            }
          }}
          sx={{ width: 150 }}
        >
          <MenuItem value="calendar">Day</MenuItem>
          <MenuItem value="month">Month</MenuItem>
        </TextField>

        <TextField
          label="Filter by Location/Branch"
          variant="outlined"
          select
          value={locationId || ''}
          onChange={e => {
            const newLocationId = e.target.value;
            handleChangeLocation(newLocationId);

            // Update searchParams
            setSearchParams(prev => {
              prev.set('locationId', newLocationId);
              return prev;
            });
          }}
          sx={{ width: 200 }}
        >
          {map(locations, (location, index) => (
            <MenuItem value={get(location, 'id')} key={index}>
              {get(location, 'name')}
            </MenuItem>
          ))}
        </TextField>

        <SelectCalendar
          dateSelected={dateSelected}
          setDateSelected={newDate => {
            setDateSelected(newDate);
            setCalendarDate(moment(newDate).toDate());
          }}
          setSearchParams={setSearchParams}
        />
      </Stack>
      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <Box
              sx={{
                backgroundColor: '#E5E5EA',
                minHeight: '50px',
                display: 'flex',
                alignItems: 'center',
                padding: '0 16px',
              }}
            >
              <Typography
                fontSize={16}
                fontWeight={500}
                color={'#000'}
                lineHeight={'24px'}
                paddingRight={2}
              >
                {find(locations, { id: locationId })?.name}
              </Typography>
              <Box
                flex={1}
                sx={{
                  position: 'relative',
                }}
              >
                <BorderLinearProgress
                  variant="determinate"
                  value={weeklyTarget === 0 ? 0 : Math.min(weeklyRevenue / weeklyTarget, 1) * 100}
                  sx={{
                    minHeight: '34px',
                    borderRadius: '22px',
                    width: '100%',
                  }}
                />
                <Typography
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                    left: '50%',
                    color: '#000',
                    fontSize: '16px',
                    fontWeight: '600',
                    lineHeight: '24px',
                  }}
                >
                  {`${formatCurrency(weeklyRevenue)} (${weeklyTarget === 0
                    ? '0.00'
                    : (Math.min(weeklyRevenue / weeklyTarget, 1) * 100).toFixed(2)
                    }%)`}
                </Typography>
              </Box>
            </Box>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Box
              sx={{
                backgroundColor: '#fff',
                minHeight: '50px',
                display: { xs: 'none', md: 'flex' },
                justifyContent: 'center',
                alignItems: 'center',
                gap: '24px',
                padding: '0 16px',
              }}
            >
              {statusRequestsNoti.map(item => (
                <Box key={item.status} display={'flex'} alignItems={'center'} gap={1}>
                  <BadgeStatusRequestIcon status={item.status} />
                  <Typography fontSize={12} fontWeight={400} color={'#000'} lineHeight={'18px'}>
                    {item.title}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Paper elevation={3} sx={{ padding: { md: 2, xs: 0 }, borderRadius: 2 }}>
              <Calendar
                localizer={localizer}
                events={canAssignOnly ? events.filter((item) => item.service_bookings?.therapist_id === userProfile?.id) : events}
                startAccessor="start"
                endAccessor="end"
                date={calendarDate}
                onNavigate={date => {
                  const newDate = moment(date).format('YYYY-MM-DD');
                  setSearchParams(prev => {
                    prev.set('dateselect', moment(date).format('DD-MM-YYYY'));
                    return prev;
                  });
                  setDateSelected(newDate);
                  setCalendarDate(date);
                }}
                defaultView={Views.DAY}
                views={[Views.DAY]}
                resources={resources}
                resourceIdAccessor="resourceId"
                resourceTitleAccessor="title"
                style={{ height: '100vh' }}
                step={15}
                timeslots={4}
                min={rangeTimeCalendar.min}
                max={rangeTimeCalendar.max}
                scrollToTime={new Date(0, 0, 0, 9, 0)}
                selectable
                onSelectSlot={handleSelectSlot}
                onSelectEvent={event => {
                  if (
                    event.service_bookings.status_request === 'Rejected' ||
                    event.service_bookings.id === 'cancel'
                  ) {
                    return;
                  }
                  dispatch(getServiceBookingId(get(event, 'service_bookings.id')));
                  dispatch(getBookingId(get(event, 'service_bookings.booking.id')));
                  handleGetDetailBooking(get(event, 'service_bookings')).then(() => {
                    toggleDrawer(true, get(event, 'service_bookings'));
                  });
                }}
                eventPropGetter={event => {
                  return {
                    className: `${event.service_bookings.status_request === 'Rejected' ? 'rejected' : event.service_bookings.id === 'cancel' ? 'cancel' : ''}`,
                    style: {
                      opacity: event.service_bookings.status_request === 'Rejected' ? 0.7 : 1,
                      cursor:
                        event.service_bookings.status_request === 'Rejected' ||
                          event.service_bookings.id === 'cancel'
                          ? 'not-allowed'
                          : 'pointer',
                      minHeight: '60px',
                      padding: '4px',
                      width: '100%',
                      backgroundColor:
                        event.service_bookings.id === 'cancel'
                          ? '#c0c0c0'
                          : colorStatusRequest(event.service_bookings.status_request),
                      // backgroundImage:
                      //   event.service_bookings.id === 'cancel' ? `url(${cancelPlanner})` : 'none',
                      overflow: 'hidden',
                      borderRadius: event.service_bookings.id !== 'cancel' ? '0 6px 6px 0' : '0px',
                      border: 'unset',
                      borderTop:
                        event.service_bookings.id !== 'cancel' ? '1px solid #391039' : 'unset',
                      borderLeft:
                        event.service_bookings.id !== 'cancel' ? '3px solid #391039' : 'unset',
                    },
                  };
                }}
                components={{
                  event: ({ event }) => {
                    const { nameCustomer, service, service_bookings, start, end } = event;
                    console.log(event);
                    return (
                      <div
                        style={{
                          position: 'relative',
                          paddingRight: 24,
                          height: '100%',
                          width: '100%',
                        }}
                      >
                        {event.service_bookings.id !== 'cancel' && (
                          <CardCalendar
                            nameCustomer={nameCustomer}
                            service={service}
                            service_bookings={service_bookings}
                            start={start}
                            end={end}
                          />
                        )}
                      </div>
                    );
                  },
                }}
              />
            </Paper>
          </Grid>
        </Grid>
      )}

      {confirmDrawer && (
        <ModalServiceBookingDetail
          setConfirmDrawer={setConfirmDrawer}
          confirmDrawer={confirmDrawer}
          bookingData={bookingData}
          handleGetDetailBooking={handleGetDetailBooking}
        />
      )}

      <ModalAddBookingSlot
        open={openModalAddBookingSlot}
        handleClose={() => {
          dispatch(setTabIndexAddBookingSlot(0));
          dispatch(setListServiceBooking([]));
          dispatch(setSelectedTimeSlots({})); // Thêm xử lý reset selectedTimeSlots
          setOpenModalAddBookingSlot(false);
        }}
        getListRoster={getListRoster}
      />
    </>
  );
}
