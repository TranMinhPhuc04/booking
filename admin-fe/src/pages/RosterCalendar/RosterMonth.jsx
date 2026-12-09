import { useState, useEffect, useRef, useReducer } from 'react';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Dialog,
  DialogTitle,
  DialogContent,
} from '@mui/material';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import format from 'date-fns/format';
import { RostersServices } from '../../services';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { TherapistServices } from '../../services';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useLocation } from '../../context/LocationContext';
import { BorderLinearProgress } from '../RosterCalendar/GlobalStyle';
import CalendarStyle from './CalendarStyle';
import { colorStatusRequest } from '../../utils/colorStatusRequest';
import BadgeStatusRequestIcon from '../../components/Badge/BadgeStatusRequestIcon';
// import { checkPastDateAndNotify } from '../../helpers/DayTime';
import { ACCESS_TOKEN, commonSettings, httpClient } from '../../utils/settings';
import { createGlobalStyle } from 'styled-components';
import _ from 'lodash';
import ModalServiceBookingDetail from '../../components/Modal/ModalServiceBookingDetail/ModalServiceBookingDetail';
import ModalAddBookingSlot from '../../components/Modal/ModalAddBookingSlot/ModalAddBookingSlot';
import { RosterServices } from '../../services';
import { useDispatch, useSelector } from 'react-redux';
import { getServiceBookingId, getBookingId } from '../../store/reducers/serviceBooking.reducer';
import axios from 'axios';
import { useTenant } from '../../context/TenantContext';
import { useNavigate } from 'react-router-dom';
import {
  getAppointmentTime,
  setChooseDay,
  setListServiceBooking,
  setSelectedTherapistRoster,
  setSelectedTimeSlots,
  setTabIndexAddBookingSlot,
} from '../../store/reducers/booking.reducer';
import { useNotification } from '../../context/NotificationContext';

const CalendarStyle = createGlobalStyle`
  .rbc-month-row {
    min-height: 193px;
  }
  
  /* Ẩn thanh scroll cho webkit browsers */
  .scrollbar-hide::-webkit-scrollbar {
    display: none;
  }
  
  /* Ẩn thanh scroll cho Firefox */
  .scrollbar-hide {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
`;

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales: {
    'en-US': require('date-fns/locale/en-US'),
  },
});

const EventItem = ({ event, onClick }) => {
  const isRejected = event.status === 'Rejected';
  const getInitials = name => {
    if (!name || name.trim() === '') return 'N/A';
    return name
      .trim()
      .split(' ')
      .map(word => word && word[0])
      .filter(Boolean)
      .join('')
      .toUpperCase();
  };

  const getAvatarColor = name => {
    const colors = [
      'bg-blue-100 text-blue-600',
      'bg-green-100 text-green-600',
      'bg-purple-100 text-purple-600',
      'bg-yellow-100 text-yellow-600',
      'bg-pink-100 text-pink-600',
    ];
    const index = name.length % colors.length;
    return colors[index];
  };

  return (
    <div
      className={`w-full text-xs p-1.5 rounded ${!isRejected ? 'cursor-pointer hover:opacity-80' : 'opacity-60'}`}
      style={{ backgroundColor: colorStatusRequest(event.status) }}
      onClick={!isRejected ? () => onClick && onClick(event) : undefined}
    >
      <div className="flex items-center gap-2">
        <div
          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-medium ${getAvatarColor(event.therapist_name || 'Unknown')}`}
        >
          {getInitials(event.therapist_name)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-base text-black truncate">
            {event.customer_name || 'Unknown Customer'}
          </div>
          <div className="text-xs text-gray-500 truncate">
            with {event.therapist_name || 'Unknown Therapist'}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <BadgeStatusRequestIcon status={event.status} />
          <span className="text-gray-500 ml-1 shrink-0 font-mono tabular-nums">
            {format(event.start, 'HH:mm')}
          </span>
        </div>
      </div>
    </div>
  );
};

const MODAL_TYPES = {
  NONE: 'NONE',
  SERVICE: 'SERVICE',
  EVENTS: 'EVENTS',
  THERAPIST_SELECTION: 'THERAPIST_SELECTION',
};

// Unified Modal Manager
const ModalManager = ({
  modalType,
  onClose,
  // Service Modal Props
  selectedService,
  // Events Modal Props
  selectedDate,
  selectedEvents,
  onEventClick,
  // Therapist Selection Modal Props
  therapists = [], // Nhận therapists từ props
  selectedTherapists,
  onTherapistSelectionChange,
  isLoading = false, // Thêm loading prop
}) => {
  const getModalProps = () => {
    switch (modalType) {
      case MODAL_TYPES.SERVICE:
        return {
          maxWidth: '400px',
          title: 'Chi tiết dịch vụ',
        };
      case MODAL_TYPES.EVENTS:
        return {
          maxWidth: '400px',
          title: selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : '',
        };
      case MODAL_TYPES.THERAPIST_SELECTION:
        return {
          maxWidth: '400px',
          title: 'All Therapists',
        };
      default:
        return { maxWidth: '400px', title: '' };
    }
  };

  const renderContent = () => {
    switch (modalType) {
      case MODAL_TYPES.SERVICE:
        return (
          <div className="space-y-4 py-4">
            <div>
              <div className="text-sm text-gray-500 mb-1">Thời gian</div>
              <div className="text-base">
                {selectedService?.start
                  ? format(new Date(selectedService.start), 'HH:mm - dd/MM/yyyy')
                  : ''}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Therapist</div>
              <div className="text-base">{selectedService?.therapist_name || 'N/A'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Khách hàng</div>
              <div className="text-base">{selectedService?.customer_name || 'N/A'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Giá</div>
              <div className="text-base">${selectedService?.price || 0}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Status</div>
              <div className="text-base">{selectedService?.status}</div>
            </div>
          </div>
        );

      case MODAL_TYPES.EVENTS:
        return (
          <div className="space-y-2">
            {selectedEvents?.map((event, index) => (
              <EventItem key={index} event={event} onClick={onEventClick} />
            ))}
          </div>
        );

      case MODAL_TYPES.THERAPIST_SELECTION:
        return (
          <TherapistSelectionContent
            therapists={therapists} // Truyền therapists từ props
            selectedTherapists={selectedTherapists}
            onSelectionChange={onTherapistSelectionChange}
            isLoading={isLoading} // Sẽ được truyền từ main component
          />
        );

      default:
        return null;
    }
  };

  const modalProps = getModalProps();

  return (
    <Dialog
      open={modalType !== MODAL_TYPES.NONE}
      onClose={onClose}
      sx={{
        '& .MuiDialog-paper': {
          maxWidth: modalProps.maxWidth,
          width: '100%',
          borderRadius: '16px',
        },
      }}
    >
      {modalType === MODAL_TYPES.THERAPIST_SELECTION ? (
        <>
          <DialogTitle className="px-4 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center">
                  <span className="text-orange-600 text-sm">👥</span>
                </div>
                <span className="text-lg font-medium">{modalProps.title}</span>
              </div>
              <button
                onClick={e => {
                  e.stopPropagation();
                  onClose();
                }}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          </DialogTitle>
          <DialogContent className="p-0">{renderContent()}</DialogContent>
        </>
      ) : (
        <>
          <DialogTitle>
            <div className="flex items-center justify-between">
              <div className="text-lg font-medium">{modalProps.title}</div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          </DialogTitle>
          <DialogContent className={modalType === MODAL_TYPES.EVENTS ? 'p-4 mt-4' : ''}>
            {renderContent()}
          </DialogContent>
        </>
      )}
    </Dialog>
  );
};

// Lodash utilities for event data processing
const EventUtils = {
  // Group events by date
  groupEventsByDate: events => {
    return _.groupBy(events, event => format(new Date(event.from_time), 'yyyy-MM-dd'));
  },

  // Group events by therapist - sử dụng Map để tối ưu
  groupEventsByTherapist: events => {
    const therapistGroups = new Map();
    events.forEach(event => {
      const therapistId = event.therapist_id;
      if (!therapistGroups.has(therapistId)) {
        therapistGroups.set(therapistId, []);
      }
      therapistGroups.get(therapistId).push(event);
    });
    return Object.fromEntries(therapistGroups);
  },

  // Filter events by status
  filterEventsByStatus: (events, statuses) => {
    return _.filter(events, event => _.includes(statuses, event.status_request));
  },

  // Sort events by time
  sortEventsByTime: events => {
    return _.sortBy(events, event => new Date(event.from_time));
  },

  // Get events for specific date
  getEventsForDate: (events, date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return _.filter(events, event => {
      const eventDate = format(new Date(event.from_time), 'yyyy-MM-dd');
      return eventDate === dateStr;
    });
  },

  // Calculate total revenue for events
  calculateTotalRevenue: events => {
    return _.sumBy(events, 'price');
  },

  // Get unique service types - sử dụng Map để tối ưu
  getUniqueServices: events => {
    const servicesMap = new Map();
    events.forEach(event => {
      if (!servicesMap.has(event.service_id)) {
        servicesMap.set(event.service_id, {
          id: event.service_id,
          name: event.service_name || 'Unknown Service',
        });
      }
    });
    return Array.from(servicesMap.values());
  },

  // Transform service booking data to calendar events (OLD VERSION)
  transformToCalendarEvents: (serviceBookings, therapistName) => {
    return _.map(serviceBookings, booking => ({
      id: booking.id,
      booking_id: booking.booking_id,
      from_time: booking.from_time,
      start: new Date(booking.from_time),
      status: booking.status_request,
      therapist_name: therapistName,
      service: 'Service', // Default service name
      name: therapistName,
    }));
  },

  // Transform service booking data to calendar events (NEW API VERSION)
  transformToCalendarEventsNew: (serviceBookings, therapistName, therapistId) => {
    return _.map(serviceBookings, booking => {
      return {
        id: booking.id,
        booking_id: booking.booking_id,
        from_time: booking.from_time,
        start: new Date(booking.from_time),
        status: booking.status_request,
        therapist_name: therapistName,
        therapist_id: therapistId, // Thêm therapist_id để có thể filter
        name: therapistName,
        price: Number.parseFloat(booking.subtotal_after_discount || 0),
        customer_name: booking.booking
          ? `${booking.booking.first_name || ''} ${booking.booking.last_name || ''}`.trim()
          : '',
      };
    });
  },

  // Calculate revenue excluding invalid statuses
  calculateValidRevenue: events => {
    const invalidStatuses = ['Rejected', 'WaitingPayment', 'Undentified', 'Expired'];
    const validEvents = _.filter(events, event => !_.includes(invalidStatuses, event.status));
    return _.sumBy(validEvents, 'price');
  },

  // Calculate revenue for specific date (excluding invalid statuses)
  calculateDayRevenue: (events, date) => {
    const dayEvents = EventUtils.getEventsForDate(events, date);
    // Filter theo trạng thái hợp lệ trước khi tính revenue
    const invalidStatuses = ['Rejected', 'WaitingPayment', 'Undentified', 'Expired'];
    const validDayEvents = _.filter(dayEvents, event => !_.includes(invalidStatuses, event.status));
    return _.sumBy(validDayEvents, 'price');
  },

  // Calculate total revenue for all events
  calculateTotalRevenue: events => {
    return EventUtils.calculateValidRevenue(events);
  },

  // Calculate percentage safely, handling edge cases
  calculatePercentage: (revenue, target) => {
    // Handle invalid inputs
    if (!revenue || revenue <= 0) return 0;
    if (!target || target <= 0) return null; // Will display as "N/A"

    return (revenue / target) * 100;
  },

  // Format percentage for display
  formatPercentage: (revenue, target) => {
    const percentage = EventUtils.calculatePercentage(revenue, target);

    if (percentage === null) return 'N/A';
    if (percentage === 0) return '0%';
    if (percentage > 9999) return '>9999%'; // Cap very high percentages

    return `${percentage.toFixed(2)}%`;
  },
};

const DayCell = ({
  date,
  onEventClick,
  onCellClick,
  onTherapistClick,
  therapists = [],
  allEvents = [],
  currentMonthTarget = 0,
  isTherapistAvailable,
  getTherapistWorkingHours,
  getTherapistWorkingType,
}) => {
  const getInitials = name => {
    if (!name || name.trim() === '') return 'N/A';
    return name
      .trim()
      .split(' ')
      .map(word => word && word[0])
      .filter(Boolean)
      .join('')
      .toUpperCase();
  };

  const getAvatarColor = name => {
    const colors = [
      'bg-blue-100 text-blue-600',
      'bg-green-100 text-green-600',
      'bg-purple-100 text-purple-600',
      'bg-yellow-100 text-yellow-600',
      'bg-pink-100 text-pink-600',
    ];
    const index = name.length % colors.length;
    return colors[index];
  };
  // Use Lodash to get and process events for this date
  const dayEvents = allEvents.length > 0 ? EventUtils.getEventsForDate(allEvents, date) : []; // Fallback to empty array if no real events

  const sortedEvents = EventUtils.sortEventsByTime(dayEvents);

  // Calculate revenue for this day using Lodash (excluding invalid statuses)
  const dayRevenue = EventUtils.calculateDayRevenue(allEvents, date);

  // Use only real events, no dummy data fallback
  const events = sortedEvents;

  // Use Lodash to limit display events and check for more
  const displayEvents = _.take(events, 3);

  const hasMoreEvents = events.length > 3;

  // Calculate daily target by dividing monthly target by number of days in month
  const getDaysInMonth = date => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };
  const dailyTarget = currentMonthTarget > 0 ? currentMonthTarget / getDaysInMonth(date) : 1000;

  // Generate stable random revenue for demo using date as seed
  const generateRandomRevenue = date => {
    const day = date.getDate();
    const month = date.getMonth();
    const seed = day * 31 + month; // Simple seed based on date
    const random = Math.sin(seed) * 10000;
    return Math.floor(Math.abs(random) % 1200); // 0-1200 range
  };

  // Only show progress bar if there are events/data
  const hasEvents = displayEvents.length > 0;
  // Luôn sử dụng dayRevenue thực tế (đã filter theo trạng thái), không dùng random
  const demoRevenue = dayRevenue;
  const progressPercentage = hasEvents
    ? Math.min(EventUtils.calculatePercentage(demoRevenue, dailyTarget) || 0, 100)
    : 0;

  // Check if cell should be disabled (no events)
  const isDisabled = !hasEvents;

  // Dynamic progress bar color based on percentage
  const getProgressColor = percentage => {
    if (percentage >= 100) return 'bg-green-500';
    if (percentage >= 75) return 'bg-blue-500';
    if (percentage >= 50) return 'bg-yellow-500';
    if (percentage >= 25) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div
      className={`w-full h-full p-2 ${hasEvents ? 'cursor-pointer hover:bg-gray-50' : ''}`}
      onClick={
        hasEvents
          ? e => {
            if (
              e.target === e.currentTarget ||
              e.target.closest('.space-y-1') === e.currentTarget.querySelector('.space-y-1')
            ) {
              onCellClick(date, events);
            }
          }
          : undefined
      }
    >
      {/* Progress Bar */}
      <div
        className="w-full mb-2"
        title={`Revenue: $${demoRevenue.toFixed(0)} / $${dailyTarget.toFixed(0)} (${EventUtils.formatPercentage(demoRevenue, dailyTarget)})`}
      >
        <div className="w-full rounded-full h-1.5 bg-gray-200">
          <div
            className={`${getProgressColor(progressPercentage)} h-1.5 rounded-full transition-all duration-300`}
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1">
          <div className="w-6 h-6 p-2.5 rounded-full border border-gray-400 flex items-center justify-center">
            {format(date, 'd')}
          </div>
          <div className="flex -space-x-1">
            {/* Sử dụng Set để tránh duplicate therapist từ tất cả events trong ngày */}
            {(() => {
              // Tìm therapist unique từ tất cả events trong ngày, không chỉ displayEvents
              const uniqueTherapistsSet = new Set();
              const uniqueTherapists = [];

              dayEvents.forEach(event => {
                const therapistName = event.therapist_name || 'Unknown Therapist';
                if (!uniqueTherapistsSet.has(therapistName)) {
                  uniqueTherapistsSet.add(therapistName);
                  uniqueTherapists.push(event);
                }
              });

              const displayTherapists = uniqueTherapists.slice(0, 3);

              return (
                <>
                  {displayTherapists.map((event, index) => {
                    const therapistName = event.therapist_name || 'Unknown Therapist';
                    return (
                      <div
                        key={`${therapistName}-${index}`}
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-medium border border-white ${getAvatarColor(therapistName)}`}
                        title={therapistName}
                      >
                        {getInitials(therapistName)}
                      </div>
                    );
                  })}
                  {uniqueTherapistsSet.size > 3 && (
                    <div className="w-6 h-6 rounded-full border border-white flex items-center justify-center text-[8px] font-medium bg-gray-100 text-gray-600">
                      +{uniqueTherapistsSet.size - 3}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
        <p className="text-base font-medium text-gray-500">
          $<span className="font-bold text-black">{demoRevenue}</span>
        </p>
      </div>
      <div className="space-y-1 cursor-pointer flex flex-col justify-center items-center w-full">
        {displayEvents.map((event, index) => (
          <div
            key={index}
            className={`text-xs w-full p-1.5 rounded ${event.status === 'Rejected' ? 'opacity-60' : ''}`}
            style={{ backgroundColor: colorStatusRequest(event.status) }}
          >
            <div className="flex items-center gap-1">
              <BadgeStatusRequestIcon status={event.status} />
              <span className="font-mono tabular-nums">
                {format(event.start, 'HH:mm')} {event.therapist_name || 'Unknown Therapist'}
              </span>
            </div>
          </div>
        ))}
        {hasMoreEvents && (
          <div className="text-xs text-blue-600 text-center">+{events.length - 3} more</div>
        )}

        {/* Chỉ hiển thị therapist avatars khi không có events */}
        {therapists.length > 0 && !hasEvents && (
          <div className="mt-4">
            <div className="flex justify-center gap-2 mt-2">
              {(() => {
                // Lọc therapist có available trong ngày này
                const availableTherapists = therapists.filter(therapist => {
                  // Kiểm tra availability từ payload.json
                  if (!therapist.availability || !Array.isArray(therapist.availability)) {
                    return false;
                  }

                  const targetDate = moment(date).format('YYYY-MM-DD');
                  const dayAvailability = therapist.availability.find(
                    avail => avail.date === targetDate
                  );

                  if (!dayAvailability) {
                    return false;
                  }

                  // Kiểm tra nếu hours là rỗng hoặc có status "cancel"
                  if (!dayAvailability.hours || dayAvailability.hours.length === 0) {
                    return false;
                  }

                  // Kiểm tra nếu có bất kỳ hour nào có status "cancel"
                  const hasCancelledHours = dayAvailability.hours.some(
                    hour => hour.status === 'cancel' || hour.status === 'cancelled'
                  );

                  return !hasCancelledHours;
                });

                // Tạo danh sách therapist để hiển thị
                let displayTherapists = [];

                if (hasEvents) {
                  // Nếu có events, hiển thị therapist có events trước, sau đó là therapist available
                  const therapistsWithEvents = new Set();
                  dayEvents.forEach(event => {
                    if (event.therapist_name) {
                      // Tìm therapist theo tên
                      const therapist = availableTherapists.find(t => {
                        const therapistName = `${t.first_name || ''} ${t.last_name || ''}`.trim();
                        return therapistName === event.therapist_name;
                      });
                      if (therapist) {
                        therapistsWithEvents.add(therapist.id);
                      }
                    }
                  });

                  // Sắp xếp: therapist có events trước, sau đó là therapist available
                  const withEvents = availableTherapists.filter(t =>
                    therapistsWithEvents.has(t.id)
                  );
                  const withoutEvents = availableTherapists.filter(
                    t => !therapistsWithEvents.has(t.id)
                  );

                  displayTherapists = [...withEvents, ...withoutEvents].slice(0, 4);
                } else {
                  // Nếu không có events, chỉ hiển thị therapist available
                  displayTherapists = availableTherapists.slice(0, 4);
                }

                return (
                  <>
                    {displayTherapists.map((therapist, index) => {
                      const therapistName =
                        `${therapist.first_name || ''} ${therapist.last_name || ''}`.trim();

                      // Lấy working hours và type để hiển thị tooltip
                      const workingHours = getTherapistWorkingHours(therapist, date);
                      const workingType = getTherapistWorkingType(therapist, date);

                      // Kiểm tra xem therapist này có events trong ngày không
                      const hasEventsToday = dayEvents.some(
                        event => event.therapist_name === therapistName
                      );

                      let tooltipText = `${therapistName}`;
                      if (workingHours && workingHours.length > 0) {
                        const firstHour = workingHours[0];
                        const lastHour = workingHours[workingHours.length - 1];
                        tooltipText += `\nWorking: ${moment(firstHour.from).format('HH:mm')} - ${moment(lastHour.to).format('HH:mm')}`;
                      }
                      if (workingType) {
                        tooltipText += `\nType: ${workingType}`;
                      }
                      if (hasEventsToday) {
                        tooltipText += '\nHas bookings today';
                      }
                      tooltipText += '\nClick to book';

                      return (
                        <div
                          key={therapist.id}
                          onClick={e => {
                            e.stopPropagation(); // Ngăn không cho trigger onCellClick
                            if (onTherapistClick) {
                              onTherapistClick(therapist, date);
                            }
                          }}
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-medium border-2 border-white cursor-pointer hover:scale-110 transition-transform duration-200 ${getAvatarColor(therapistName)} ${hasEventsToday ? 'ring-2 ring-blue-400' : ''
                            }`}
                          title={tooltipText}
                        >
                          {getInitials(therapistName)}
                        </div>
                      );
                    })}
                    {availableTherapists.length > 4 && (
                      <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-medium bg-gray-100 text-gray-600">
                        +{availableTherapists.length - 4}
                      </div>
                    )}
                    {availableTherapists.length === 0 && (
                      <div className="text-xs text-gray-400 text-center">
                        No therapists available
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Content component for therapist selection
const TherapistSelectionContent = ({
  therapists = [], // Nhận therapists từ props
  selectedTherapists = [],
  onSelectionChange,
  isLoading = false,
}) => {
  // Khi component mount, tự động select all nếu chưa có selection
  useEffect(() => {
    if (therapists.length > 0 && selectedTherapists.length === 0) {
      const allTherapistIds = therapists.map(therapist => therapist.id);
      onSelectionChange(allTherapistIds);
    }
  }, [therapists, selectedTherapists.length, onSelectionChange]);

  const handleToggle = therapistId => {
    if (isLoading) return; // Không cho phép thay đổi khi loading

    const newSelected = selectedTherapists.includes(therapistId)
      ? selectedTherapists.filter(id => id !== therapistId)
      : [...selectedTherapists, therapistId];

    onSelectionChange(newSelected);
  };

  const handleClearAll = () => {
    if (isLoading) return; // Không cho phép thay đổi khi loading
    // Chỉ clear data trong modal, không gọi API
    onSelectionChange([]);
  };

  const handleSelectAll = () => {
    if (isLoading) return; // Không cho phép thay đổi khi loading
    const allTherapistIds = therapists.map(therapist => therapist.id);
    onSelectionChange(allTherapistIds);
  };

  const getAvatarColor = name => {
    const colors = [
      'bg-cyan-400',
      'bg-pink-400',
      'bg-orange-400',
      'bg-purple-400',
      'bg-indigo-400',
    ];
    const index = (name || '').length % colors.length;
    return colors[index];
  };

  const getInitials = name => {
    if (!name || name.trim() === '') return 'N/A';
    return name
      .trim()
      .split(' ')
      .map(word => word && word[0])
      .filter(Boolean)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium">Therapists</h3>
        <div className="flex gap-2">
          <button
            onClick={e => {
              e.stopPropagation();
              handleSelectAll();
            }}
            className={`text-green-500 font-medium hover:text-green-600 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={isLoading}
          >
            Select all
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-4 mb-4">
          <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mr-2"></div>
          <span className="text-gray-600">Updating therapist selection...</span>
        </div>
      )}

      <div className="space-y-3 max-h-60 overflow-y-auto">
        {therapists.length === 0 ? (
          <div className="text-center py-4 text-gray-500">No therapists available</div>
        ) : (
          therapists.map(therapist => {
            const therapistName =
              `${therapist.first_name || ''} ${therapist.last_name || ''}`.trim();
            const isSelected = selectedTherapists.includes(therapist.id);

            // Kiểm tra availability của therapist
            const hasAvailability =
              therapist.availability &&
              Array.isArray(therapist.availability) &&
              therapist.availability.length > 0;

            // Lấy thông tin working type nếu có
            const workingType = hasAvailability ? therapist.availability[0]?.working_type : null;

            // Kiểm tra xem therapist có available trong tháng hiện tại không
            const currentMonth = moment().format('YYYY-MM');
            const hasCurrentMonthAvailability =
              hasAvailability &&
              therapist.availability.some(
                avail =>
                  avail.date.startsWith(currentMonth) &&
                  avail.hours &&
                  avail.hours.length > 0 &&
                  !avail.hours.some(hour => hour.status === 'cancel' || hour.status === 'cancelled')
              );

            return (
              <div
                key={therapist.id}
                className={`flex items-center justify-between cursor-pointer hover:bg-gray-50 p-2 rounded-lg ${isLoading ? 'opacity-50 cursor-not-allowed' : ''
                  } ${!hasCurrentMonthAvailability ? 'opacity-40 bg-gray-100' : ''}`}
                onClick={e => {
                  e.stopPropagation();
                  if (hasCurrentMonthAvailability) {
                    handleToggle(therapist.id);
                  }
                }}
                title={
                  !hasCurrentMonthAvailability
                    ? 'Therapist not available this month'
                    : 'Click to select/deselect'
                }
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full ${getAvatarColor(therapistName)} flex items-center justify-center`}
                  >
                    <span className="text-white font-medium text-sm">
                      {getInitials(therapistName)}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-base font-medium">
                      {therapistName || 'Unknown Therapist'}
                    </span>
                    {workingType && (
                      <span className="text-xs text-gray-500 capitalize">{workingType}</span>
                    )}
                    {!hasCurrentMonthAvailability && (
                      <span className="text-xs text-red-500">Not available this month</span>
                    )}
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isSelected ? 'bg-orange-500 border-orange-500' : 'border-gray-300'
                    } ${isLoading || !hasCurrentMonthAvailability ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isSelected && <span className="text-white text-sm">✓</span>}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const LocationHeader = ({
  name,
  revenue,
  target,
  locationId,
  onTherapistChange,
  therapists = [],
  selectedTherapist,
  isExpanded = false,
  onOpenTherapistModal,
  selectedTherapists = [],
}) => {
  const handleTherapistSelectionChange = selected => {
    // Convert to the existing single selection format
    onTherapistChange(selected.length === 1 ? selected[0] : '');
    // API sẽ được gọi tự động thông qua handleTherapistChange
  };

  const getDisplayText = () => {
    if (selectedTherapists.length === 0) return 'All Therapists';
    if (selectedTherapists.length === 1) {
      const therapist = therapists.find(t => t.id === selectedTherapists[0]);
      if (therapist) {
        return (
          `${therapist.first_name || ''} ${therapist.last_name || ''}`.trim() || 'Unknown Therapist'
        );
      }
    }
    return `${selectedTherapists.length} Therapists`;
  };

  return (
    <div className="w-full bg-[#E5E5EA]">
      <div className="flex items-center gap-4">
        <span className="text-base text-nowrap font-medium text-black leading-6 ">{name}</span>
        {isExpanded && (
          <div className="flex-1  shrink-0 relative">
            <BorderLinearProgress
              variant="determinate"
              value={EventUtils.calculatePercentage(revenue, target) || 0}
              className="min-h-[34px] rounded-[22px] w-full"
            />
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-black md:text-base text-nowrap font-semibold leading-6">
              ${Number(revenue ?? 0).toLocaleString()} (
              {EventUtils.formatPercentage(revenue, target)})
            </span>
          </div>
        )}
        {therapists.length > 0 && (
          <button
            onClick={e => {
              e.stopPropagation();
              onOpenTherapistModal();
            }}
            className="px-4 py-2 bg-white border rounded-full border-gray-300 hover:bg-gray-50 flex items-center gap-2 shrink-0"
          >
            <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center md:hidden ">
              <span className="text-orange-600 text-xs">👥</span>
            </div>
            <span className="text-sm font-medium truncate md:block hidden">{getDisplayText()}</span>
          </button>
        )}
      </div>

      {/* Therapist modal will be handled by global ModalManager */}
    </div>
  );
};

// Calendar state reducer - REMOVED

// Modal state reducer
const modalReducer = (state, action) => {
  switch (action.type) {
    case 'OPEN_MODAL':
      return { ...state, modalType: action.payload };
    case 'CLOSE_MODAL':
      return { ...state, modalType: MODAL_TYPES.NONE };
    case 'SET_SERVICE':
      return { ...state, selectedService: action.payload };
    case 'SET_EVENTS':
      return { ...state, selectedDate: action.payload.date, selectedEvents: action.payload.events };
    case 'SET_DRAWER':
      return { ...state, confirmDrawer: action.payload };
    case 'SET_BOOKING_DATA':
      return { ...state, bookingData: action.payload };
    case 'SET_CAME_FROM_EVENTS':
      return { ...state, cameFromEventsDialog: action.payload };
    default:
      return state;
  }
};

export default function RosterMonth() {
  const { locations, location, locationId, handleChangeLocation } = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { notification } = useNotification();

  // Calendar state - đơn giản hóa theo pattern MultiAccordion
  const [expanded, setExpanded] = useState(''); // Chỉ mở 1 accordion tại một thời điểm
  const [loading, setLoading] = useState(false);
  const [selectedTherapist, setSelectedTherapist] = useState('');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedTherapists, setSelectedTherapists] = useState([]);

  // Data state cho từng location riêng biệt
  const [data, setData] = useState({}); // { locationId: { therapists, revenue, bookings, originalBookings, monthlyTarget } }

  // Load tracking system
  const [loadedLocations, setLoadedLocations] = useState(new Set());

  // AbortController để hủy request cũ
  let controller = new AbortController();
  // Key lần fetch gần nhất (tránh gọi 2 lần)
  const lastFetchKeyRef = useRef('');

  // Load key function
  const getLoadKey = (locationId, currentDate) => {
    return `${locationId}-${moment(currentDate).format('YYYY-MM')}`;
  };

  // Modal state
  const [modalState, modalDispatch] = useReducer(modalReducer, {
    modalType: MODAL_TYPES.NONE,
    selectedService: null,
    selectedDate: null,
    selectedEvents: [],
    confirmDrawer: false,
    bookingData: null,
    cameFromEventsDialog: false,
  });

  // State cho modal booking slot
  const [isBookingSlotModalOpen, setIsBookingSlotModalOpen] = useState(false);
  const [selectedDateForBooking, setSelectedDateForBooking] = useState(null);

  const {
    modalType,
    selectedService,
    selectedDate,
    selectedEvents,
    confirmDrawer,
    bookingData,
    cameFromEventsDialog,
  } = modalState;

  const token = commonSettings.getStorage(ACCESS_TOKEN);
  const { tenantId } = useTenant();

  // Function để lấy detail booking (tương tự RosterCalendar)
  const handleGetDetailBooking = async service_bookings => {
    try {
      const response = await RosterServices.getDetailBooking(service_bookings?.booking_id);
      modalDispatch({ type: 'SET_BOOKING_DATA', payload: { ...response } || null });
    } catch (error) {
      // Error fetching booking details
    }
  };

  // Function để toggle drawer/modal
  const toggleDrawer = (open, booking) => {
    modalDispatch({ type: 'SET_DRAWER', payload: open });
  };

  // Function để mở modal booking slot
  const openBookingSlotModal = date => {
    setSelectedDateForBooking(date);
    setIsBookingSlotModalOpen(true);
  };

  // Function để đóng modal booking slot
  const closeBookingSlotModal = () => {
    dispatch(setTabIndexAddBookingSlot(0));
    dispatch(setListServiceBooking([]));
    dispatch(setSelectedTimeSlots({}));
    setIsBookingSlotModalOpen(false);
    setSelectedDateForBooking(null);
  };

  // Function để xử lý khi click vào therapist avatar
  const handleTherapistClick = (therapist, date) => {
    // Kiểm tra ngày có phải là quá khứ không - chặn hoàn toàn nếu là ngày quá khứ
    // if (checkPastDateAndNotify(date, notification)) {
    //   return; // Chặn hoàn toàn - không hiện modal, không dispatch gì cả
    // }

    // Dispatch selected therapist vào Redux
    dispatch(setSelectedTherapistRoster(therapist.id));

    // Set ngày được chọn
    const chooseDay = moment(date).format('YYYY-MM-DD');
    const appointmentTime = moment(date).format('YYYY-MM-DD HH:mm:ss');
    dispatch(setChooseDay(chooseDay));
    dispatch(getAppointmentTime(appointmentTime));

    // Mở modal booking slot
    setSelectedDateForBooking(date);
    setIsBookingSlotModalOpen(true);
  };

  // Custom setConfirmDrawer function để handle EventsDialog logic
  const handleSetConfirmDrawer = open => {
    if (!open && cameFromEventsDialog) {
      // Nếu đóng modal và đã mở từ EventsDialog, quay lại EventsDialog
      modalDispatch({ type: 'SET_CAME_FROM_EVENTS', payload: false });
      modalDispatch({ type: 'OPEN_MODAL', payload: MODAL_TYPES.EVENTS });
    }
    modalDispatch({ type: 'SET_DRAWER', payload: open });
  };

  // Utility function để lấy ngày đầu tháng với moment
  const getStartOfMonth = date => {
    return moment(date).startOf('month').format('YYYY-MM-DD');
  };

  // Utility function để lấy ngày cuối tháng với moment
  const getEndOfMonth = date => {
    return moment(date).endOf('month').format('YYYY-MM-DD');
  };

  // Helper function để lấy data cho location
  const getLocationData = locationId => {
    return (
      data[locationId] || {
        therapists: [],
        revenue: 0,
        bookings: [],
        originalBookings: [],
        monthlyTarget: 0,
      }
    );
  };

  // Helper function để kiểm tra therapist có available trong ngày cụ thể không
  const isTherapistAvailable = (therapist, date) => {
    if (!therapist.availability || !Array.isArray(therapist.availability)) {
      return false;
    }

    const targetDate = moment(date).format('YYYY-MM-DD');
    const dayAvailability = therapist.availability.find(avail => avail.date === targetDate);

    if (!dayAvailability) {
      return false;
    }

    // Kiểm tra nếu hours là rỗng hoặc có status "cancel"
    if (!dayAvailability.hours || dayAvailability.hours.length === 0) {
      return false;
    }

    // Kiểm tra nếu có bất kỳ hour nào có status "cancel"
    const hasCancelledHours = dayAvailability.hours.some(
      hour => hour.status === 'cancel' || hour.status === 'cancelled'
    );

    return !hasCancelledHours;
  };

  // Helper function để lấy working hours của therapist trong ngày cụ thể
  const getTherapistWorkingHours = (therapist, date) => {
    if (!therapist.availability || !Array.isArray(therapist.availability)) {
      return null;
    }

    const targetDate = moment(date).format('YYYY-MM-DD');
    const dayAvailability = therapist.availability.find(avail => avail.date === targetDate);

    if (!dayAvailability || !dayAvailability.hours || dayAvailability.hours.length === 0) {
      return null;
    }

    // Kiểm tra nếu có bất kỳ hour nào có status "cancel"
    const hasCancelledHours = dayAvailability.hours.some(
      hour => hour.status === 'cancel' || hour.status === 'cancelled'
    );

    if (hasCancelledHours) {
      return null;
    }

    return dayAvailability.hours;
  };

  // Helper function để lấy working type của therapist trong ngày cụ thể
  const getTherapistWorkingType = (therapist, date) => {
    if (!therapist.availability || !Array.isArray(therapist.availability)) {
      return null;
    }

    const targetDate = moment(date).format('YYYY-MM-DD');
    const dayAvailability = therapist.availability.find(avail => avail.date === targetDate);

    return dayAvailability ? dayAvailability.working_type : null;
  };

  const handleGetAllServiceBookings = async (locationId, therapistIds) => {
    try {
      const startOfMonth = getStartOfMonth(currentDate);
      const endOfMonth = getEndOfMonth(currentDate);

      // Tạo params cho API call
      const params = {
        location_id: locationId,
        start_date: startOfMonth,
        end_date: endOfMonth,
      };

      // Ưu tiên dùng therapistIds truyền vào, fallback về state
      const ids = Array.isArray(therapistIds) ? therapistIds : selectedTherapists;
      if (ids && ids.length > 0) {
        params.therapist_ids = ids;
      }

      const res = await RosterServices.getTherapistBookingsByTimeRange(params);

      // Xử lý dữ liệu từ API mới (res.data.data.data)
      if (res.data.data.data) {
        const therapistsData = res.data.data.data; // Đúng level này

        // Transform service bookings cho calendar từ API mới
        const allBookings = [];
        _.forEach(therapistsData, therapist => {
          if (therapist.serviceBookings && Array.isArray(therapist.serviceBookings)) {
            // Tạo tên từ first_name + last_name (handle null/undefined)
            const therapistName =
              `${therapist.first_name || ''} ${therapist.last_name || ''}`.trim();

            const transformedBookings = EventUtils.transformToCalendarEventsNew(
              therapist.serviceBookings,
              therapistName,
              therapist.id // Thêm therapist.id để có thể filter
            );

            allBookings.push(...transformedBookings);
          }
        });

        // Calculate total revenue for this location
        const totalRevenue = EventUtils.calculateTotalRevenue(allBookings);

        // Update data state cho location này (CHỈ cập nhật bookings và revenue, GIỮ NGUYÊN therapists)
        setData(prev => ({
          ...prev,
          [locationId]: {
            ...prev[locationId],
            revenue: totalRevenue,
            bookings: allBookings,
            originalBookings: allBookings,
          },
        }));
      } else {
      }
    } catch (error) {
      console.error('❌ Error fetching service bookings:', error);
      // Error fetching service bookings - chỉ clear bookings, giữ nguyên therapists
      setData(prev => ({
        ...prev,
        [locationId]: {
          ...prev[locationId],
          bookings: [],
          originalBookings: [],
          revenue: 0,
        },
      }));
    }
  };

  const handleGetAllTherapist = async locationId => {
    try {
      const res = await TherapistServices.getListTherapist(locationId);

      // Set therapists data - handle both res and res.data structure
      const therapistsData = res || [];

      // Update therapists for specific location in data state
      setData(prev => ({
        ...prev,
        [locationId]: {
          ...prev[locationId],
          therapists: therapistsData,
        },
      }));
    } catch (error) {
      // Clear therapists on error for this location
      setData(prev => ({
        ...prev,
        [locationId]: {
          ...prev[locationId],
          therapists: [],
        },
      }));
    }
  };

  const fetchMonthlyTarget = async location_id => {
    try {
      const resTargets = await httpClient.get(`/api/targets/monthly`, {
        params: {
          location_id: location_id,
          year: currentDate.getFullYear(),
        },
      });

      if (resTargets.data.monthly) {
        const currentMonth = currentDate.getMonth() + 1; // getMonth() returns 0-11, but API uses 1-12

        // Filter target theo tháng hiện tại
        const monthlyTarget = resTargets.data.monthly.find(
          target => target.month === currentMonth && target.location_id === location_id
        );

        // Set target amount, fallback to 0 if not found
        const targetAmount = monthlyTarget ? Number.parseFloat(monthlyTarget.target_amount) : 0;

        // Update target in data state
        setData(prev => ({
          ...prev,
          [location_id]: {
            ...prev[location_id],
            monthlyTarget: targetAmount,
          },
        }));
      }
    } catch (error) {
      console.error('❌ Error fetching monthly target:', error);
      // Set target to 0 on error
    }
  };

  const handleTherapistChange = therapistId => {
    setSelectedTherapist(therapistId);

    // Convert single selection to array format và gọi API ngay với mảng mới
    const selectedArray = therapistId ? [therapistId] : [];
    setSelectedTherapists(selectedArray);

    if (expanded) {
      setLoading(true);
      handleGetAllServiceBookings(expanded, selectedArray).finally(() => {
        setLoading(false);
      });
    }
  };

  const handleTherapistSelectionChange = selected => {
    // Cập nhật state và gọi API ngay với mảng mới
    setSelectedTherapists(selected);

    if (expanded) {
      setLoading(true);
      handleGetAllServiceBookings(expanded, selected).finally(() => {
        setLoading(false);
      });
    }
  };

  const handleAccordionChange = panel => async (event, isExpanded) => {
    controller.abort(); // Hủy request trước
    controller = new AbortController(); // Tạo controller mới

    setExpanded(isExpanded ? panel : ''); // Mở panel mới, đóng panel cũ
    setSelectedTherapist(''); // Reset selected therapist
    setSelectedTherapists([]); // Reset multi-select therapists khi mở accordion mới

    if (isExpanded) {
      // Cập nhật location trong context khi expand
      handleChangeLocation(panel);

      setLoading(true);

      try {
        // Luôn gọi đầy đủ 3 API khi expand accordion
        await Promise.all([
          handleGetAllTherapist(panel),
          handleGetAllServiceBookings(panel, []), // mặc định không filter
          fetchMonthlyTarget(panel),
        ]);

        // Mark location as loaded sau khi fetch thành công
        const loadKey = getLoadKey(panel, currentDate);
        setLoadedLocations(prev => new Set([...prev, loadKey]));
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('❌ Error loading location data:', error);
        }
      } finally {
        setLoading(false);
      }
    }
  };

  // Function để filter service bookings theo therapist theo từng location
  // REMOVED: Không cần thiết nữa vì đã chuyển sang gọi API với therapist_ids

  const handleOpenTherapistModal = () => {
    // Chỉ mở modal, không tự động check tất cả therapist
    modalDispatch({ type: 'OPEN_MODAL', payload: MODAL_TYPES.THERAPIST_SELECTION });
  };

  // Bỏ effect phụ thuộc originalServiceBookings vì đã chuyển sang data theo location

  // Effect khi load trang lần đầu - auto expand location đầu tiên
  useEffect(() => {
    if (locations.length > 0 && !expanded && locationId) {
      // Clear data trước khi auto expand (dùng data state theo location)
      setData({});

      // Auto expand location từ context
      setExpanded(locationId);
      setSelectedTherapist('');
      setSelectedTherapists([]);

      // Luôn fetch data cho location từ context khi load trang
      setLoading(true);
      Promise.all([
        handleGetAllTherapist(locationId),
        handleGetAllServiceBookings(locationId, selectedTherapists),
        fetchMonthlyTarget(locationId),
      ]).finally(() => {
        setLoading(false);
        // Mark location as loaded sau khi fetch thành công
        const loadKey = getLoadKey(locationId, currentDate);
        setLoadedLocations(prev => new Set([...prev, loadKey]));
      });
    }
  }, [locations, locationId]);

  // Effect để reload data khi currentDate thay đổi và có location đang expand
  useEffect(() => {
    if (expanded && currentDate) {
      setLoading(true);

      // Luôn gọi đầy đủ 3 API khi thay đổi tháng
      Promise.all([
        handleGetAllTherapist(expanded),
        handleGetAllServiceBookings(expanded, selectedTherapists),
        fetchMonthlyTarget(expanded),
      ]).finally(() => {
        setLoading(false);
        // Mark location as loaded sau khi fetch thành công
        const loadKey = getLoadKey(expanded, currentDate);
        setLoadedLocations(prev => new Set([...prev, loadKey]));
      });
    }
  }, [currentDate]);

  // Effect để theo dõi thay đổi location từ context
  useEffect(() => {
    if (locationId && locationId !== expanded) {
      // Khi location thay đổi trong context, tự động expand location mới
      setExpanded(locationId);
      setSelectedTherapist('');
      setSelectedTherapists([]);

      // Fetch data cho location mới
      setLoading(true);
      Promise.all([
        handleGetAllTherapist(locationId),
        handleGetAllServiceBookings(locationId, []),
        fetchMonthlyTarget(locationId),
      ]).finally(() => {
        setLoading(false);
        const loadKey = getLoadKey(locationId, currentDate);
        setLoadedLocations(prev => new Set([...prev, loadKey]));
      });
    }
  }, [locationId]);

  const handlePrevMonth = () => {
    setLoading(true);
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };

  const handleNextMonth = () => {
    setLoading(true);
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  return (
    <>
      <CalendarStyle />
      <div className="p-4">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center gap-4">
            {/* View Type Dropdown */}
            <select
              value="month"
              onChange={e => {
                if (e.target.value === 'calendar') {
                  navigate('/roster');
                }
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              <option value="calendar">Day</option>
              <option value="month">Month</option>
            </select>

            <button onClick={handlePrevMonth} className="p-2 hover:bg-gray-100 rounded-full">
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <span className="text-lg font-medium">{format(currentDate, 'MMMM yyyy')}</span>
            <button onClick={handleNextMonth} className="p-2 hover:bg-gray-100 rounded-full">
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
        {locations.map(location => (
          <Accordion
            key={location.id}
            expanded={expanded === location.id}
            className="rounded-xl mb-2"
            onChange={handleAccordionChange(location.id)}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              className="rounded-xl"
              sx={{
                backgroundColor: '#E5E5EA',
                '& .MuiAccordionSummary-content': {
                  margin: 0,
                },
              }}
            >
              <LocationHeader
                name={location.name}
                revenue={expanded === location.id ? getLocationData(location.id).revenue : 0}
                target={expanded === location.id ? getLocationData(location.id).monthlyTarget : 0}
                locationId={location.id}
                therapists={expanded === location.id ? getLocationData(location.id).therapists : []}
                selectedTherapist={selectedTherapist}
                onTherapistChange={handleTherapistChange}
                isExpanded={expanded === location.id}
                onOpenTherapistModal={handleOpenTherapistModal}
                selectedTherapists={selectedTherapists}
              />
            </AccordionSummary>
            <AccordionDetails className="p-4 relative">
              {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm z-10 rounded-lg">
                  <div className="w-12 h-12 border-4 border-gray-200 border-t-orange-500 rounded-full animate-spin mb-3" />
                  <div className="text-gray-600 font-medium">Loading calendar...</div>
                </div>
              )}
              {expanded === location.id && (
                <div className="overflow-auto max-h-[600px] scrollbar-hide">
                  <Calendar
                    localizer={localizer}
                    events={expanded === location.id ? getLocationData(location.id).bookings : []}
                    startAccessor="start"
                    endAccessor="end"
                    style={{ height: '600px', minWidth: '800px' }}
                    slotPropGetter={() => ({
                      style: {
                        backgroundColor: '#f5f5f5',
                      },
                    })}
                    views={['month']}
                    defaultView="month"
                    date={currentDate}
                    onNavigate={date => setCurrentDate(date)}
                    toolbar={false}
                    components={{
                      month: {
                        dateHeader: () => null, // Ẩn header mặc định
                      },
                      dateCellWrapper: props => {
                        const isInCurrentMonth = props.value.getMonth() === currentDate.getMonth();
                        return (
                          <div className={`rbc-day-bg ${!isInCurrentMonth ? 'bg-gray-100' : ''} `}>
                            {isInCurrentMonth && (
                              <DayCell
                                date={props.value}
                                therapists={
                                  expanded === location.id
                                    ? getLocationData(location.id).therapists
                                    : []
                                }
                                allEvents={
                                  expanded === location.id
                                    ? getLocationData(location.id).bookings
                                    : []
                                }
                                currentMonthTarget={
                                  expanded === location.id
                                    ? getLocationData(location.id).monthlyTarget
                                    : 0
                                }
                                onEventClick={async event => {
                                  // Dispatch service booking ID và booking ID vào Redux
                                  dispatch(getServiceBookingId(event.id));
                                  dispatch(getBookingId(event.booking_id));

                                  // Tạo service_bookings object tương tự RosterCalendar
                                  const service_bookings = {
                                    booking_id: event.booking_id,
                                    id: event.id,
                                  };

                                  // Get detail booking và mở modal
                                  await handleGetDetailBooking(service_bookings);
                                  toggleDrawer(true, service_bookings);
                                }}
                                onCellClick={(date, events) => {
                                  modalDispatch({ type: 'SET_EVENTS', payload: { date, events } });
                                  modalDispatch({
                                    type: 'OPEN_MODAL',
                                    payload: MODAL_TYPES.EVENTS,
                                  });
                                }}
                                onTherapistClick={handleTherapistClick}
                                isTherapistAvailable={isTherapistAvailable}
                                getTherapistWorkingHours={getTherapistWorkingHours}
                                getTherapistWorkingType={getTherapistWorkingType}
                              />
                            )}
                          </div>
                        );
                      },
                    }}
                    formats={{
                      dayFormat: (date, culture, localizer) =>
                        localizer.format(date, 'EEE', culture).toUpperCase(),
                    }}
                  />
                </div>
              )}
            </AccordionDetails>
          </Accordion>
        ))}
      </div>

      <ModalManager
        modalType={modalType}
        onClose={() => {
          modalDispatch({ type: 'CLOSE_MODAL' });
          modalDispatch({ type: 'SET_SERVICE', payload: null });
          modalDispatch({ type: 'SET_CAME_FROM_EVENTS', payload: false });
        }}
        // Service Modal Props
        selectedService={selectedService}
        // Events Modal Props
        selectedDate={selectedDate}
        selectedEvents={selectedEvents}
        onEventClick={async event => {
          // Dispatch service booking ID và booking ID vào Redux
          dispatch(getServiceBookingId(event.id));
          dispatch(getBookingId(event.booking_id));

          // Tạo service_bookings object tương tự RosterCalendar
          const service_bookings = {
            booking_id: event.booking_id,
            id: event.id,
          };

          // Remember that we came from EventsDialog
          modalDispatch({ type: 'SET_CAME_FROM_EVENTS', payload: true });

          // Get detail booking và mở modal
          await handleGetDetailBooking(service_bookings);
          toggleDrawer(true, service_bookings);

          // Tạm thời ẩn EventsDialog (sẽ được hiện lại khi đóng ModalServiceBookingDetail)
          modalDispatch({ type: 'CLOSE_MODAL' });
        }}
        // Therapist Selection Modal Props
        therapists={expanded ? getLocationData(expanded).therapists : []} // Truyền therapists data đã có sẵn
        selectedTherapists={selectedTherapists}
        onTherapistSelectionChange={handleTherapistSelectionChange}
        isLoading={loading} // Truyền loading state cho ModalManager
      />

      {/* ModalServiceBookingDetail */}
      {confirmDrawer && (
        <ModalServiceBookingDetail
          setConfirmDrawer={handleSetConfirmDrawer}
          confirmDrawer={confirmDrawer}
          bookingData={bookingData}
          handleGetDetailBooking={handleGetDetailBooking}
        />
      )}

      {/* ModalAddBookingSlot */}
      <ModalAddBookingSlot
        open={isBookingSlotModalOpen}
        handleClose={closeBookingSlotModal}
        location={location}
        getListRoster={() => {
          // Refresh roster data khi cần thiết
          if (expanded) {
            handleGetAllServiceBookings(expanded, selectedTherapists);
          }
        }}
      />
    </>
  );
}
