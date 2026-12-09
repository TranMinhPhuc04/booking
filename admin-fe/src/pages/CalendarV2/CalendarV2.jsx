import React, { useEffect, useMemo, useRef, useState } from 'react';
import CardStatusBooking from '../../components/CardStatusBooking/CardStatusBooking';
import FullCalendar from '@fullcalendar/react';
import resourceTimelinePlugin from '@fullcalendar/resource-timeline';
import resourcePlugin from '@fullcalendar/resource';
import resourceTimeGridPlugin from '@fullcalendar/resource-timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import scrollGridPlugin from '@fullcalendar/scrollgrid';
import './style.scss';
import { CalendarServies } from '../../services/Calendar.services';
import {
  LinearProgress,
  Popover,
  Typography,
  Divider,
  List,
  ListItem,
  ListItemButton,
} from '@mui/material';
import moment from 'moment';
import ButtonCustom from '../../components/Button/ButtonCustom';
import SelectSingle from '../../components/Select/SelectSingle';
import { ArrowBack } from '@mui/icons-material';
import { ArrowForward } from '@mui/icons-material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { useLocation } from '../../context/LocationContext';
import { cloneDeep, drop, get, isEmpty, keyBy, map } from 'lodash';
import formatCurrency from '../../utils/formatCurrency';
import useTitle from '../../hooks/useTitle';
import { RosterServices } from '../../services';
import { useDispatch, useSelector } from 'react-redux';
import { getBookingId, getServiceBookingId } from '../../store/reducers/serviceBooking.reducer';
import ModalServiceBookingDetail from '../../components/Modal/ModalServiceBookingDetail/ModalServiceBookingDetail';
import { useSearchParams } from 'react-router-dom';
import {
  getAppointmentTime,
  setChooseDay,
  setListServiceBooking,
  setSelectedTherapistRoster,
  setSelectedTimeSlots,
  setTabIndexAddBookingSlot,
} from '../../store/reducers/booking.reducer';
import ModalAddBookingSlot from '../../components/Modal/ModalAddBookingSlot/ModalAddBookingSlot';
import { useTenant } from '../../context/TenantContext';
import { setListTherapist as setListTherapistReducer } from './../../store/reducers/roster.reducer';
import ModalAddBusyTime from '../../components/Modal/ModalAddBusyTime/ModalAddBusyTime';
import { useNotification } from '../../context/NotificationContext';
import { usePermissions } from '../../context/PermissionContext';
import { BOOKING_PERMISSIONS } from '../../constants/permission';

const statusMap = {
  approved: 'confirmed',
  pending: 'awaiting',
  inservice: 'inservice',
  completed: 'completed',
  done: 'done',
  busytime: 'busytime',
};

const CalendarV2 = () => {
  const schedulerLicenseKey =
    import.meta?.env?.VITE_FC_LICENSE_KEY || 'GPL-My-Project-Is-Open-Source';
  useTitle('Calendar');
  const { userProfile } = useSelector(state => state.UserReducer);
  const { hasPermission, permissions } = usePermissions();
  const canCreateBooking = hasPermission(BOOKING_PERMISSIONS.MANAGE.CREATE);
  const canRescheduleServiceBooking = hasPermission(
    BOOKING_PERMISSIONS.MANAGE.RESCHEDULE_SERVICE_BOOKING
  );
  const viewLocationRevenue = hasPermission(BOOKING_PERMISSIONS.VIEW.LOCATION_REVENUE);
  const { notification } = useNotification();
  const { tenantId } = useTenant();
  const dispatch = useDispatch();
  const { locations, handleChangeLocation: handleChangeLocationLocationContext } = useLocation();
  const { bookingId } = useSelector(state => state.ServiceBookingReducer);
  const [searchParams, setSearchParams] = useSearchParams();
  // Đọc params từ URL khi component mount
  const dateFromUrl = searchParams.get('date');
  const [openModalAddBookingSlot, setOpenModalAddBookingSlot] = useState(false);
  const [locationSelect, setLocationSelect] = useState(null);
  const [therapistSelected, setTherapistSelected] = useState('all');
  // Ưu tiên date từ URL, nếu không có thì dùng ngày hiện tại
  const [dateSelect, setDateSelect] = useState(dateFromUrl || moment().format('YYYY-MM-DD'));
  const [listTherapist, setListTherapist] = useState([]);
  const [events, setEvents] = useState([]);
  const [revenue, setRevenue] = useState();
  const [bookingData, setBookingData] = useState(null);
  const [openCal, setOpenCal] = useState(false);
  const [datePickerAnchor, setDatePickerAnchor] = useState(null);
  const [confirmDrawer, setConfirmDrawer] = useState(false);
  const [popoverAnchor, setPopoverAnchor] = useState(null);
  const [popoverData, setPopoverData] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [openBusyTime, setOpenBusyTime] = useState({
    openModal: false,
    pickDay: null,
    fromTime: null,
  });
  const [isLoadingCalendar, setIsLoadingCalendar] = useState(false);
  const calRef = useRef(null);
  const calendarContainerRef = useRef(null);
  const anchorElementRef = useRef(null);
  // Ref để tránh loop khi sync state lên URL
  const isSyncingToUrlRef = useRef(false);
  const getTherapistRevenue = therapistId => {
    if (!revenue || !revenue?.byTherapist) return 0;
    const key = String(therapistId ?? '');
    const value = revenue.byTherapist[key];
    return typeof value === 'number' ? value : 0;
  };

  const gotoAndSetDate = m => {
    // Không cho phép navigate nếu đang loading
    if (isLoadingCalendar) return;

    const next = m.utc();
    const newDate = next.format('YYYY-MM-DD');
    setDateSelect(newDate);

    // Cập nhật URL
    isSyncingToUrlRef.current = true;
    const params = new URLSearchParams(searchParams);
    params.set('date', newDate);
    setSearchParams(params, { replace: true });
    setTimeout(() => {
      isSyncingToUrlRef.current = false;
    }, 100);

    try {
      calRef.current?.getApi()?.gotoDate(next.toDate());
    } catch (e) {
      // ignore
    }
  };

  const handlePrevDay = () => {
    const m = moment.utc(dateSelect, 'YYYY-MM-DD').subtract(1, 'day');
    gotoAndSetDate(m);
  };

  const handleNextDay = () => {
    const m = moment.utc(dateSelect, 'YYYY-MM-DD').add(1, 'day');
    gotoAndSetDate(m);
  };

  const handleToday = () => {
    const todayLocal = moment().format('YYYY-MM-DD');
    gotoAndSetDate(moment.utc(todayLocal, 'YYYY-MM-DD'));
  };

  // Function để lấy thời gian hiện tại local dưới dạng UTC Date
  // FullCalendar với timeZone="UTC" sẽ hiển thị đúng vị trí local time
  const getNow = () => {
    const now = moment(currentTime);
    // Tạo UTC Date từ local time (giữ nguyên giờ/phút để hiển thị đúng local time trên calendar UTC)
    const utcDate = moment
      .utc({
        year: now.year(),
        month: now.month(),
        date: now.date(),
        hour: now.hour(),
        minute: now.minute(),
        second: now.second(),
      })
      .toDate();
    return utcDate;
  };

  // Update currentTime mỗi phút để thanh line đỏ di chuyển
  useEffect(() => {
    // Update ngay lập tức
    setCurrentTime(new Date());

    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update mỗi phút

    return () => clearInterval(interval);
  }, []);

  const handleGetDataForCalendar = async (location, date) => {
    const locationId = location?.id;
    if (locationId) {
      setIsLoadingCalendar(true);
      // Navigate calendar đến đúng ngày trước khi load data
      if (calRef.current?.getApi()) {
        const targetDate = moment.utc(date, 'YYYY-MM-DD').toDate();
        calRef.current.getApi().gotoDate(targetDate);
      }

      try {
        const therapistRes = await CalendarServies.getTherapistAvaileble(date, locationId);
        const dataTherapistObject = keyBy(therapistRes, 'id');
        dispatch(setListTherapistReducer(dataTherapistObject));
        const newListTherapist = therapistRes.map(therapist => {
          // Parse available_therapistslot để lấy giờ làm việc
          const workingHours = therapist.available_therapistslot?.[0] || null;
          let startTime = null;
          let endTime = null;

          if (workingHours && workingHours.status === 'on') {
            // Parse UTC to ensure consistency with FullCalendar timezone
            const fromUtc = moment.utc(workingHours.from_time);
            const toUtc = moment.utc(workingHours.to_time);
            startTime = fromUtc.format('HH:mm');
            endTime = toUtc.format('HH:mm');
          }

          return {
            id: therapist.id,
            title: therapist.name, // FullCalendar dùng title làm default
            extendedProps: {
              displayName: therapist.name,
              revenue: '$0',
              workingHours: workingHours?.status === 'on' ? { startTime, endTime } : null,
              color: therapist.color,
            },
          };
        });
        setListTherapist(newListTherapist);

        const bookingRes = await CalendarServies.getServiceBookingForListTherapist(
          date,
          locationId
        );
        const mapped = bookingRes
          .filter(bk => bk?.therapist_id && bk?.from_time && bk?.to_time)
          .map(bk => {
            // Truyền trực tiếp ISO string từ API, không parse hay convert gì cả
            // FullCalendar sẽ tự parse và giữ nguyên giá trị UTC
            const start = bk.from_time;
            const duration = moment(bk.to_time).diff(moment(bk.from_time), 'minutes');
            const end =
              duration < 15
                ? moment(bk.to_time)
                    .add(15 - duration, 'minutes')
                    .format('YYYY-MM-DD HH:mm:ss')
                : bk.to_time;
            const rawStatus = String(bk.status_request || '').toLowerCase();
            const normalizedStatus = statusMap[rawStatus] || 'awaiting';
            const classNames = [
              'booking-event',
              normalizedStatus ? `booking-${normalizedStatus}` : undefined,
            ].filter(Boolean);

            const preventEdit =
              normalizedStatus === 'busytime' ||
              normalizedStatus === 'confirmed' ||
              normalizedStatus === 'completed' ||
              normalizedStatus === 'inservice' ||
              normalizedStatus === 'done';

            return {
              id: bk.id,
              resourceId: bk.therapist_id,
              start,
              end,
              title: '',
              classNames,
              overlap: true,
              extendedProps: {
                status: normalizedStatus,
                price: bk.price,
                bookingCode: bk.booking?.booking_code,
                bookingId: bk.booking?.id,
                customerName: bk.booking?.customer,
                serviceName: bk.service?.name,
                status_payment: bk.status_payment,
                status_booking_note: bk.status_booking_note,
                fromTime: bk.from_time,
                toTime: bk.to_time,
                description: bk.description ? bk.description : '',
              },
              editable: canRescheduleServiceBooking ? !preventEdit : false,
              durationEditable: false,
              resourceEditable: canRescheduleServiceBooking ? !preventEdit : false,
            };
          });
        setEvents(mapped);

        // Force FullCalendar refresh events sau khi set events
        setTimeout(() => {
          if (calRef.current?.getApi()) {
            calRef.current.getApi().refetchEvents();
          }
        }, 100);

        const revenueRes = await CalendarServies.getRevenueByDate(date, locationId);
        setRevenue(revenueRes);
      } catch (error) {
        console.error('Error loading calendar data:', error);
      } finally {
        setIsLoadingCalendar(false);
      }
    } else {
      setIsLoadingCalendar(false);
    }
  };

  // Đọc từ URL params khi mount/refresh - Nếu có thì dùng, không có thì set default
  useEffect(() => {
    // Bỏ qua nếu đang sync state lên URL (tránh loop)
    if (isSyncingToUrlRef.current) return;
    if (isEmpty(locations)) return;

    const urlLocationId = searchParams.get('location_id');
    const urlDate = searchParams.get('date');

    // Nếu có location_id trong URL → tìm và set location đó
    if (urlLocationId) {
      const foundLocation = locations.find(loc => String(loc.id) === String(urlLocationId));
      if (foundLocation) {
        setLocationSelect(prev => {
          if (!prev || String(prev.id) !== String(urlLocationId)) {
            return foundLocation;
          }
          return prev;
        });
        try {
          handleChangeLocationLocationContext(foundLocation.id);
        } catch (e) {
          // ignore
        }
      } else {
        // Location_id trong URL không tồn tại trong locations mới (có thể do đổi tenant)
        // → Reset về location đầu tiên và update URL
        const firstLocation = locations[0];
        if (firstLocation) {
          setLocationSelect(firstLocation);
          try {
            handleChangeLocationLocationContext(firstLocation.id);
          } catch (e) {
            // ignore
          }

          // Update URL với location_id mới
          isSyncingToUrlRef.current = true;
          const params = new URLSearchParams(searchParams);
          params.set('location_id', firstLocation.id);
          setSearchParams(params, { replace: true });
          setTimeout(() => {
            isSyncingToUrlRef.current = false;
          }, 100);
        }
      }
    } else {
      // Không có location_id → lấy location đầu tiên, set state và update URL
      const firstLocation = locations[0];
      if (firstLocation) {
        setLocationSelect(firstLocation);
        try {
          handleChangeLocationLocationContext(firstLocation.id);
        } catch (e) {
          // ignore
        }

        // Update URL với location_id
        isSyncingToUrlRef.current = true;
        const params = new URLSearchParams(searchParams);
        params.set('location_id', firstLocation.id);
        setSearchParams(params, { replace: true });
        setTimeout(() => {
          isSyncingToUrlRef.current = false;
        }, 100);
      }
    }

    // Nếu có date trong URL → dùng date đó
    if (urlDate && urlDate !== dateSelect) {
      setDateSelect(urlDate);
    } else if (!urlDate) {
      // Không có date → dùng ngày hiện tại và update URL
      const today = moment().format('YYYY-MM-DD');
      if (!dateSelect || dateSelect !== today) {
        setDateSelect(today);
      }

      // Update URL với date (chỉ khi chưa có)
      if (!searchParams.get('date')) {
        isSyncingToUrlRef.current = true;
        const params = new URLSearchParams(searchParams);
        params.set('date', today);
        setSearchParams(params, { replace: true });
        setTimeout(() => {
          isSyncingToUrlRef.current = false;
        }, 100);
      }
    }
  }, [locations, searchParams, tenantId]); // Chạy khi locations load, searchParams thay đổi, hoặc tenantId đổi

  // Reset data khi tenantId thay đổi
  useEffect(() => {
    if (!tenantId) return;

    setEvents([]);
    setListTherapist([]);
    setRevenue(undefined);
    setBookingData(null);
    setTherapistSelected('all');
    setPopoverAnchor(null);
    setPopoverData(null);
    // Reset locationSelect khi tenant đổi để tránh giữ location cũ
    setLocationSelect(null);

    // Reset selection & modals
    try {
      calRef.current?.getApi()?.unselect?.();
    } catch (e) {
      // ignore
    }

    // Location và date sẽ được xử lý bởi effect đọc từ URL
    // Nếu có trong URL thì dùng, không có thì set default
  }, [tenantId]);

  // Sync locationSelect lên URL khi user chọn location khác
  useEffect(() => {
    // Bỏ qua nếu đang sync từ URL (tránh loop)
    if (isSyncingToUrlRef.current) return;
    if (!locationSelect?.id) return;

    const currentLocationId = searchParams.get('location_id');
    if (String(locationSelect.id) !== String(currentLocationId)) {
      isSyncingToUrlRef.current = true;
      const params = new URLSearchParams(searchParams);
      params.set('location_id', locationSelect.id);
      setSearchParams(params, { replace: true });
      setTimeout(() => {
        isSyncingToUrlRef.current = false;
      }, 100);
    }
  }, [locationSelect, setSearchParams, searchParams]);

  useEffect(() => {
    if (locationSelect && dateSelect && !isEmpty(permissions)) {
      dispatch(setChooseDay(dateSelect));
      handleGetDataForCalendar(locationSelect, dateSelect);
    }
  }, [locationSelect, dateSelect, permissions]);

  // Đảm bảo calendar navigate đến đúng ngày sau khi events được load và calendar đã render
  useEffect(() => {
    if (dateSelect && calRef.current?.getApi()) {
      const targetDate = moment.utc(dateSelect, 'YYYY-MM-DD').toDate();
      const calendarApi = calRef.current.getApi();
      const currentDate = calendarApi.getDate();

      // Chỉ navigate nếu ngày hiện tại của calendar khác với dateSelect
      if (!moment.utc(currentDate).isSame(moment.utc(dateSelect), 'day')) {
        calendarApi.gotoDate(targetDate);
        // Refetch events sau khi navigate
        setTimeout(() => {
          calendarApi.refetchEvents();
        }, 100);
      }
    }
  }, [dateSelect, events]);

  // Cleanup anchor element khi component unmount
  useEffect(() => {
    return () => {
      if (anchorElementRef.current && anchorElementRef.current.parentNode) {
        document.body.removeChild(anchorElementRef.current);
        anchorElementRef.current = null;
      }
    };
  }, []);

  const toggleDrawer = (open, booking) => {
    setConfirmDrawer({ open, booking });
  };

  const renderEventContent = info => {
    const p = info.event.extendedProps || {};
    // caculate duration by from_time and to_time
    const duration = moment(p.toTime).diff(moment(p.fromTime), 'minutes');
    return (
      <div className="p-0 h-full overflow-y-hidden flex justify-center">
        <CardStatusBooking
          status={p.status}
          customerName={p.customerName}
          fromTime={p.fromTime}
          serviceName={p.serviceName}
          price={p.price}
          hasDeposit={false}
          hasNotes={p.status_booking_note}
          hasArrived={false}
          hasPaidFull={p.status_payment}
          description={p.description}
          duration={duration}
          onClick={() => {
            dispatch(getServiceBookingId(get(info, 'event.id')));
            dispatch(getBookingId(get(info, 'event.extendedProps.bookingId')));
            handleGetDetailBooking({
              booking_id: get(info, 'event.extendedProps.bookingId'),
            }).then(res => {
              toggleDrawer(true, {});
            });
          }}
        />
      </div>
    );
  };

  const resourceLabelContent = arg => {
    const name = arg.resource?.extendedProps?.displayName || arg.resource?.title || '';
    const revenue = arg.resource?.extendedProps?.revenue || '';
    const initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(s => s[0])
      .join('')
      .toUpperCase();

    return (
      <>
        <div className="booking-col-header">
          <div className="w-full p-0.5">
            <LinearProgress
              variant="determinate"
              sx={{
                height: '3px',
              }}
              value={80}
            />
          </div>
          <div className="booking-col-header__content">
            <div className="booking-col-header__avatar" aria-hidden>
              {initials || 'AV'}
            </div>
            <div className="booking-col-header__info">
              <div className="booking-col-header__name" title={name}>
                {name}
              </div>
              {revenue ? (
                <div className="booking-col-header__revenue">
                  {formatCurrency(getTherapistRevenue(arg?.resource?.id))}
                </div>
              ) : null}
            </div>
            <div className="booking-col-header__menu" aria-label="More" role="button" tabIndex={0}>
              ⋮
            </div>
          </div>
        </div>
      </>
    );
  };

  // Apply disabled class vào slots ngoài giờ làm việc sau khi calendar render
  useEffect(() => {
    if (listTherapist.length === 0) return;

    const applyDisabledSlots = () => {
      // Tìm tất cả các resource columns
      const resourceCols = document.querySelectorAll('.fc-timegrid-col[data-resource-id]');

      // Tìm bảng slots để lấy thông tin thời gian
      const slotsTable = document.querySelector('.fc-timegrid-slots table tbody');
      if (!slotsTable) return;

      const slotRows = slotsTable.querySelectorAll('tr');

      resourceCols.forEach((col, colIndex) => {
        const resourceId = col.getAttribute('data-resource-id');
        const therapist = listTherapist.find(t => t.id === resourceId);

        if (!therapist) return;

        const workingHours = therapist.extendedProps?.workingHours;

        // Parse giờ làm việc
        let workStartMinutes = 0;
        let workEndMinutes = 1440; // 24h

        if (!workingHours || !workingHours.startTime || !workingHours.endTime) {
          // Nếu không có giờ làm việc, disable toàn bộ
          workStartMinutes = 1440;
          workEndMinutes = 0;
        } else {
          const [workStartHour, workStartMin] = workingHours.startTime.split(':').map(Number);
          const [workEndHour, workEndMin] = workingHours.endTime.split(':').map(Number);
          workStartMinutes = workStartHour * 60 + workStartMin;
          workEndMinutes = workEndHour * 60 + workEndMin;
        }

        // Tìm slot lanes trong resource column (có thể nằm trong .fc-timegrid-col-bg hoặc overlay)
        // Hoặc tạo overlay div cho các slot disabled
        slotRows.forEach((row, rowIndex) => {
          const slotTimeCell = row.querySelector('.fc-timegrid-slot[data-time]');
          if (!slotTimeCell) return;

          const timeStr = slotTimeCell.getAttribute('data-time'); // Format: "HH:MM:SS"
          const [hour, minute] = timeStr.split(':').map(Number);
          const slotStartMinutes = hour * 60 + minute;
          const slotEndMinutes = slotStartMinutes + 30; // Slot kéo dài 30 phút

          // Check nếu slot nằm ngoài giờ làm việc
          const isDisabled =
            slotEndMinutes <= workStartMinutes || slotStartMinutes >= workEndMinutes;

          // Tìm hoặc tạo disabled overlay cho slot này trong resource column
          const colFrame = col.querySelector('.fc-timegrid-col-frame');
          if (!colFrame) return;

          // Tìm slot lane tương ứng trong bảng slots (chung cho tất cả resources)
          const slotLane = row.querySelector('.fc-timegrid-slot-lane');
          if (slotLane) {
            // Tạo data attribute để track
            slotLane.setAttribute(`data-resource-${resourceId}-disabled`, isDisabled);
          }

          // Tạo overlay div trong resource column để hiển thị disabled
          const overlayId = `disabled-overlay-${resourceId}-${rowIndex}`;
          let overlay = colFrame.querySelector(`#${overlayId}`);

          if (isDisabled) {
            if (!overlay) {
              overlay = document.createElement('div');
              overlay.id = overlayId;
              overlay.className = 'fc-slot-disabled-overlay';
              colFrame.appendChild(overlay);
            }

            // Tính vị trí top dựa trên offsetTop của row trong slots table
            const slotsTableBody = slotsTable;
            const rowOffsetTop = row.offsetTop;
            const slotHeight = 32; // 32px per slot

            overlay.style.position = 'absolute';
            overlay.style.top = `${rowOffsetTop}px`;
            overlay.style.left = '0';
            overlay.style.right = '0';
            overlay.style.height = `${slotHeight}px`;
            overlay.style.zIndex = '1';
          } else if (overlay) {
            overlay.remove();
          }
        });
      });
    };

    // Apply sau khi DOM render
    const timeoutId = setTimeout(applyDisabledSlots, 100);

    // Re-apply khi calendar re-render
    const observer = new MutationObserver(() => {
      setTimeout(applyDisabledSlots, 50);
    });

    const calendarEl = calRef.current?.el || document.querySelector('.fc');
    if (calendarEl) {
      observer.observe(calendarEl, {
        childList: true,
        subtree: true,
      });
    }

    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [listTherapist]);

  // Chặn selection ngoài giờ làm việc (đồng bộ theo UTC)
  const selectAllow = selectInfo => {
    const resource = selectInfo.resource;
    if (!resource) return false;

    const workingHours = resource.extendedProps?.workingHours;
    if (!workingHours || !workingHours.startTime || !workingHours.endTime) {
      // Nếu không có giờ làm việc, không cho phép selection
      return false;
    }

    // Parse giờ làm việc (UTC HH:mm)
    const [workStartHour, workStartMin] = workingHours.startTime.split(':').map(Number);
    const [workEndHour, workEndMin] = workingHours.endTime.split(':').map(Number);
    const workStartMinutes = workStartHour * 60 + workStartMin;
    const workEndMinutes = workEndHour * 60 + workEndMin;

    // Parse thời gian selection theo UTC
    const startUtc = moment.utc(selectInfo.start);
    const endUtc = moment.utc(selectInfo.end);
    const startMinutes = startUtc.hours() * 60 + startUtc.minutes();
    const endMinutes = endUtc.hours() * 60 + endUtc.minutes();

    // Chỉ cho phép selection nếu toàn bộ vùng selection nằm trong giờ làm việc
    // Selection phải bắt đầu từ workStartMinutes trở đi và kết thúc trước workEndMinutes
    return startMinutes >= workStartMinutes && endMinutes <= workEndMinutes;
  };

  const handleChangeLocation = evt => {
    const id = evt.target.value;
    const found = Array.isArray(locations) ? locations.find(l => l.id === id) : null;
    if (found) {
      setLocationSelect(found);
      // Đồng bộ vào Context
      try {
        handleChangeLocationLocationContext(found.id);
      } catch (e) {
        // ignore
      }
      // URL sẽ được cập nhật bởi effect sync locationSelect
    }
  };

  const handleSelectSlot = selectInfo => {
    // prevent if user not have permission to create booking
    if (!canCreateBooking) return;

    // Tạo một anchor element từ vị trí click
    const jsEvent = selectInfo.jsEvent;
    if (!jsEvent) return;
    // Cleanup anchor cũ nếu có
    if (anchorElementRef.current && anchorElementRef.current.parentNode) {
      document.body.removeChild(anchorElementRef.current);
    }

    // Tạo một div element để làm anchor cho Popover
    const anchorElement = document.createElement('div');
    anchorElement.style.position = 'fixed';
    anchorElement.style.left = `${jsEvent.clientX}px`;
    anchorElement.style.top = `${jsEvent.clientY}px`;
    anchorElement.style.width = '1px';
    anchorElement.style.height = '1px';
    anchorElement.style.pointerEvents = 'none';
    document.body.appendChild(anchorElement);

    anchorElementRef.current = anchorElement;

    setPopoverAnchor(anchorElement);

    setPopoverData({
      start: selectInfo.start,
      end: selectInfo.end,
      resource: selectInfo.resource,
    });

    // Unselect để không hiển thị highlight selection
    try {
      calRef.current?.getApi()?.unselect();
    } catch (e) {
      // ignore
    }
  };

  const handleClosePopover = () => {
    if (anchorElementRef.current && anchorElementRef.current.parentNode) {
      document.body.removeChild(anchorElementRef.current);
      anchorElementRef.current = null;
    }
    setPopoverAnchor(null);
    setPopoverData(null);
  };

  const formatPopoverDateTime = date => {
    if (!date) return '';
    const m = moment.utc(date);
    return m.format('HH:mm, ddd, D MMM'); // Format: "11:30am, Wed, 1 Jan"
  };

  const handleGetDetailBooking = async service_bookings => {
    try {
      if (service_bookings?.booking_id) {
        const response = await RosterServices.getDetailBooking(service_bookings?.booking_id);
        setBookingData(response ? cloneDeep(response) : null);
      } else {
        const response = await RosterServices.getDetailBooking(bookingId);
        setBookingData(response ? cloneDeep(response) : null);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const slotTime = useMemo(() => {
    if (dateSelect && locationSelect) {
      const weekDay = moment(dateSelect, 'YYYY-MM-DD').format('dddd');
      const businessHours = locationSelect?.business_hours?.[weekDay];
      // { "hours": "09:00 AM - 06:00 PM", "status": "on" }
      if (businessHours?.status === 'on' && businessHours?.hours) {
        const [start, end] = businessHours.hours.split(' - ');
        return {
          min: moment(start, 'hh:mm A').format('HH:mm:ss'),
          max: moment(end, 'hh:mm A').format('HH:mm:ss'),
        };
      }
    }
    // Return default nếu không có business hours
    return {
      min: '07:00:00',
      max: '23:00:00',
    };
  }, [dateSelect, locationSelect]);

  return (
    <>
      <LocalizationProvider dateAdapter={AdapterMoment}>
        <div className="w-full min-h-screen bg-white calendar-layout">
          <div className="calendar-navigate pt-5 flex justify-between items-center">
            <div className="navigate-left flex items-center gap-2">
              {/* <ButtonCustom variant="outline" size="md">
                Export
              </ButtonCustom> */}
              {/* <SelectSingle
                fullWidth={false}
                value={therapistSelected}
                options={[
                  { value: 'all', label: 'All Therapist' },
                  ...map(listTherapist, (item) => ({ value: item.id, label: item.title })),
                ]}
              /> */}
              <SelectSingle
                fullWidth={false}
                value={locationSelect?.id || ''}
                onChange={handleChangeLocation}
                options={map(locations, item => {
                  return {
                    value: item.id,
                    label: item.name,
                  };
                })}
              />
            </div>
            <div className="navigate-center flex items-center gap-3">
              <ButtonCustom
                variant="outline"
                size="md"
                onClick={handlePrevDay}
                disabled={isLoadingCalendar}
                loading={isLoadingCalendar}
              >
                <ArrowBack fontSize="14" />
              </ButtonCustom>
              <ButtonCustom
                size="md"
                onClick={handleToday}
                disabled={
                  isLoadingCalendar || moment(dateSelect, 'YYYY-MM-DD').isSame(moment(), 'day')
                }
              >
                Today
              </ButtonCustom>
              <ButtonCustom
                variant="outline"
                size="md"
                onClick={e => {
                  setDatePickerAnchor(e.currentTarget);
                  setOpenCal(true);
                }}
                disabled={isLoadingCalendar}
              >
                {moment(dateSelect).format('ddd, DD MMM YY')}
              </ButtonCustom>
              <DatePicker
                open={openCal}
                onClose={() => setOpenCal(false)}
                value={moment.utc(dateSelect)}
                onChange={val => {
                  if (!val || isLoadingCalendar) return;
                  const next = val.utc();
                  gotoAndSetDate(next);
                  setOpenCal(false);
                }}
                slotProps={{
                  textField: { sx: { display: 'none' } },
                  popper: { anchorEl: datePickerAnchor },
                }}
              />
              <ButtonCustom
                variant="outline"
                size="md"
                onClick={handleNextDay}
                disabled={isLoadingCalendar}
                loading={isLoadingCalendar}
              >
                <ArrowForward fontSize="14" />
              </ButtonCustom>
            </div>
            <div className="navigate-right flex items-center gap-3">
              <SelectSingle
                fullWidth={false}
                value="day view"
                options={[
                  {
                    value: 'day view',
                    label: 'Day View',
                  },
                  // {
                  //   value: 'week view',
                  //   label: 'Week View',
                  // },
                  // {
                  //   value: 'month view',
                  //   label: 'Month View',
                  // },
                ]}
              />
            </div>
          </div>
          {viewLocationRevenue && (
            <div className="calendar-revenue w-full mb-4">
              <div className="w-full border-b border-[#E9EAEB] bg-white">
                <div className="py-5">
                  {/* Badge group (Success) */}
                  <div
                    className="flex items-center w-full sm:w-auto gap-2 rounded-full"
                    style={{
                      backgroundColor: '#DCFAE6',
                      border: '1px solid #ABEFC6',
                      padding: '4px',
                    }}
                  >
                    {/* Message */}
                    <div
                      className="px-3 py-1 rounded-full text-[14px] font-medium"
                      style={{ color: '#067647' }}
                    >
                      {locationSelect?.name}
                    </div>

                    {/* Pill (dot + value) */}
                    <div
                      className="flex items-center gap-2 px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: '#FFFFFF', border: '1px solid #ABEFC6' }}
                    >
                      <span
                        className="inline-block rounded-full"
                        style={{ width: 8, height: 8, backgroundColor: '#17B26A' }}
                        aria-hidden
                      />
                      <span className="text-[12px] font-medium" style={{ color: '#067647' }}>
                        {formatCurrency(revenue?.total)} (0%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={calendarContainerRef} className="px-0">
            {events && (
              <FullCalendar
                key={`${dateSelect}-${locationSelect?.id || ''}`}
                ref={calRef}
                schedulerLicenseKey={schedulerLicenseKey}
                plugins={[
                  resourcePlugin,
                  resourceTimeGridPlugin,
                  resourceTimelinePlugin,
                  timeGridPlugin,
                  dayGridPlugin,
                  listPlugin,
                  interactionPlugin,
                  scrollGridPlugin,
                ]}
                initialView="resourceTimeGridDay"
                initialDate={dateSelect ? moment.utc(dateSelect, 'YYYY-MM-DD').toDate() : undefined}
                timeZone="UTC"
                headerToolbar={false}
                height="70vh"
                now={getNow()}
                nowIndicator
                stickyHeaderDates
                selectable={true}
                editable={canRescheduleServiceBooking}
                allDaySlot={false}
                resources={listTherapist}
                events={events}
                eventContent={renderEventContent}
                resourceLabelContent={resourceLabelContent}
                select={handleSelectSlot}
                selectAllow={selectAllow}
                eventOverlap={true}
                slotLabelFormat={{ hour: 'numeric', minute: '2-digit' }}
                slotLabelInterval="01:00:00"
                dayHeaderFormat={{ weekday: 'short', month: 'short', day: 'numeric' }}
                dayMinWidth={180}
                slotDuration="00:15:00"
                slotMinTime={slotTime.min}
                slotMaxTime={slotTime.max}
                scrollTime="09:00:00"
                locale="en-gb"
                eventDrop={dropInfo => {
                  const statusRequest = dropInfo.event.extendedProps.status;
                  // prevent card with status not awaiting
                  const preventEdit =
                    statusRequest === 'busytime' ||
                    statusRequest === 'confirmed' ||
                    statusRequest === 'completed' ||
                    statusRequest === 'inservice' ||
                    statusRequest === 'done';
                  if (preventEdit) return;

                  const dataResource = dropInfo.event.getResources();

                  // handle problem 2 service can't start with the same time
                  const newStartTime = moment(dropInfo.event.start)
                    .utc()
                    .format('YYYY-MM-DD HH:mm:ss');
                  console.log(calRef.current?.getApi()?.getEvents());
                  // check if newStartTime is time in past
                  const isPast = moment(newStartTime).isBefore(moment().utc());
                  if (isPast) {
                    dropInfo.revert();
                    notification({
                      message: 'You cannot assign service to the past',
                      severity: 'error',
                      duration: 3000,
                    });
                    return;
                  }

                  // "demo assigned Initial Brow Tattoo to therapist LIN null with time slot 2025-11-14 03:15 PM"
                  const dataPayload = {
                    therapist_id: dataResource[0]._resource.id,
                    from_time: moment(dropInfo.event.start).utc().format('YYYY-MM-DD HH:mm:ss'),
                    updated_by: `user ${userProfile.name} assigned ${dropInfo.event.extendedProps?.serviceName} to therapist ${dataResource[0]._resource.title} with time slot ${moment(dropInfo.event.start).utc().format('YYYY-MM-DD HH:mm:ss')}`,
                  };
                  CalendarServies.assignServiceBookingToTherapist(
                    dropInfo.event.id,
                    dataPayload
                  ).then(res => {
                    if (res) {
                      notification({
                        message: 'Update booking successfully',
                        severity: 'success',
                      });
                    } else {
                      notification({
                        message: 'Update booking failed',
                        severity: 'error',
                      });
                    }
                    handleGetDataForCalendar(locationSelect, dateSelect);
                  });

                  // dropInfo.event: Event object đã được di chuyển
                  // dropInfo.event.resourceIds: Array resource IDs mới (sau khi drop)
                  // dropInfo.event.start: Thời gian bắt đầu mới
                  // dropInfo.event.end: Thời gian kết thúc mới
                  // dropInfo.oldEvent: Event object cũ (trước khi drop)
                  // dropInfo.revert(): Function để revert lại nếu có lỗi

                  // // Lấy resourceId mới (thợ mới)
                  // const newResourceId = dropInfo.event.resourceIds?.[0];
                  // const oldResourceId = dropInfo.oldEvent.resourceIds?.[0];

                  // // Kiểm tra xem có thay đổi thợ không
                  // if (newResourceId !== oldResourceId) {
                  //   // Event đã được kéo sang thợ khác
                  //   // Gọi API để cập nhật therapist_id
                  // }

                  // // Cập nhật thời gian nếu có thay đổi
                  // // Gọi API để cập nhật from_time và to_time
                }}
              />
            )}
          </div>
        </div>
      </LocalizationProvider>
      <Popover
        open={Boolean(popoverAnchor)}
        anchorEl={popoverAnchor}
        onClose={handleClosePopover}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        PaperProps={{
          sx: {
            borderRadius: '8px',
            boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
            minWidth: 200,
            mt: 1,
          },
        }}
      >
        {popoverData && (
          <>
            <Typography
              sx={{
                px: 2,
                py: 1.5,
                fontSize: '14px',
                fontWeight: 500,
                textAlign: 'center',
                color: '#181D27',
              }}
            >
              {formatPopoverDateTime(popoverData.start)} - {popoverData?.resource?._resource?.title}
            </Typography>
            <Divider />
            <List sx={{ p: 0 }}>
              <ListItem disablePadding>
                <ListItemButton
                  onClick={() => {
                    setOpenModalAddBookingSlot(true);
                    const appointmentTime = moment(popoverData.start).format('YYYY-MM-DD HH:mm:ss');
                    dispatch(getAppointmentTime(appointmentTime));
                    handleClosePopover();
                    dispatch(setSelectedTherapistRoster(popoverData?.resource?._resource?.id));
                    // TODO: Implement add booking logic
                  }}
                  sx={{
                    px: 2,
                    py: 1.5,
                    fontSize: '14px',
                    color: '#181D27',
                    '&:hover': {
                      backgroundColor: '#f5f5f5',
                    },
                  }}
                >
                  Add booking
                </ListItemButton>
              </ListItem>
              <Divider />
              <ListItem disablePadding>
                <ListItemButton
                  onClick={() => {
                    handleClosePopover();
                    const appointmentTime = moment(popoverData.start).format('YYYY-MM-DD HH:mm:ss');
                    dispatch(getAppointmentTime(appointmentTime));
                    setOpenBusyTime({
                      ...openBusyTime,
                      openModal: true,
                      fromTime: moment(popoverData.start).utc().format('HH:mm:ss'),
                    });
                  }}
                  sx={{
                    px: 2,
                    py: 1.5,
                    fontSize: '14px',
                    color: '#181D27',
                    '&:hover': {
                      backgroundColor: '#f5f5f5',
                    },
                  }}
                >
                  Add busy time
                </ListItemButton>
              </ListItem>
            </List>
          </>
        )}
      </Popover>
      {confirmDrawer && (
        <ModalServiceBookingDetail
          setConfirmDrawer={setConfirmDrawer}
          confirmDrawer={confirmDrawer}
          bookingData={bookingData}
          handleGetDetailBooking={handleGetDetailBooking}
          getListRoster={() => {
            handleGetDataForCalendar(locationSelect, dateSelect);
          }}
        />
      )}
      {openBusyTime.openModal && (
        <ModalAddBusyTime
          setOpenBusyTime={setOpenBusyTime}
          openBusyTime={openBusyTime}
          listTherapist={listTherapist}
          getListRoster={() => {
            handleGetDataForCalendar(locationSelect, dateSelect);
          }}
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
        getListRoster={() => {
          handleGetDataForCalendar(locationSelect, dateSelect);
        }}
      />
    </>
  );
};

export default CalendarV2;
