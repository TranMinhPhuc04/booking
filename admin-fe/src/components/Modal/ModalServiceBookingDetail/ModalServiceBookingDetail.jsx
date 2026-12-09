import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  Modal,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LoadingButton from '../../../components/@extended/LoadingButton';
import FeatherIcon, { Calendar, Clock } from 'feather-icons-react';
import moment from 'moment';
import { Services, TherapistServices } from '../../../services';
import { caculateTotalMinutes } from '../../../utils/timeUtils';
import { find, get } from 'lodash';
import BadgeStatusRequest from '../../Badge/BadgeStatusRequest';
import { ArrowLeft } from 'feather-icons-react';
import { useSelector, useDispatch } from 'react-redux';
import AssignNewTherapist from './AssignNewTherapist';
import {
  getBookingId,
  getServiceBookingId,
  setReset,
} from '../../../store/reducers/serviceBooking.reducer';
import BookingAdd from '../../BookingAdd/BookingAdd';
import { getBookingIdSuccess } from '../../../store/reducers/booking.reducer';
import momentTimeZone from 'moment-timezone';
import { BookingServices } from '../../../services/Booking.services';
import CardInformationRoster from '../../Card/CardInformationRoster';
import CardBookingIdRoster from '../../Card/CardBookingIdRoster';
import useCountDown from '../../../hooks/useCountDown';
import { commonSettings } from '../../../utils/settings';
import formatCurrency from '../../../utils/formatCurrency';
import { checkPastDateAndNotify } from '../../../helpers/DayTime';
import { useNotification } from '../../../context/NotificationContext';
import CopyableInput from '../../CopyableInput/CopyableInput';
import DropdownConsentForm from '../../Dropdown/DropdownConsentForm/DropdownConsentForm';
import EditService from '../../EditService/EditService';
import SwitchConfirmedBooking from '../../Switch/SwitchConfirmedBooking/SwitchConfirmedBooking';
import PaymentCheckout from '../../PaymentCheckout/PaymentCheckout';
import DebtPaymentCheckout from '../../DebtPaymentCheckout/DebtPaymentCheckout';
import ImageUploadField from '../../ImageUploadField/ImageUploadField';
import 'react-edit-text/dist/index.css';
import RosterServices from '../../../services/Rosters.services';
import { useLocation } from '../../../context/LocationContext';
import EditServiceBooking from '../../EditService/EditServiceBooking';
import {
  resetEditService,
  setServiceBookingEdit,
} from '../../../store/reducers/editServiceBooking.reducer';
import ModalBookingHistory from '../ModalBookingHistory/ModalBookingHistory';
import { usePermissions } from '../../../context/PermissionContext';
import { useTenant } from '../../../context/TenantContext';
import { useTranslation } from 'react-i18next';

const typeCancel = [
  { value: 'noShow', label: 'No-show' },
  { value: 'customerRequest', label: 'Customer request' },
  { value: 'Incident', label: 'Incident' },
];

const paymentMethods = t => [
  { id: 'cash', label: t('booking.addNewBooking.paymentMethods.cash') },
  { id: 'card', label: t('booking.addNewBooking.paymentMethods.card') },
  { id: 'bankTransfer', label: t('booking.addNewBooking.paymentMethods.bankTransfer') },
  { id: 'payID', label: t('booking.serviceBookingDetail.payID') },
];

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  maxWidth: { xs: '415px', sm: '415px', md: '500px' },
  width: '100%',
  height: '80vh',
  bgcolor: 'background.paper',
  boxShadow: 24,
  borderRadius: '22px',
  maxHeight: '90vh',
  overflowY: 'auto',
  '&::-webkit-scrollbar': {
    display: 'none',
  },
  '-ms-overflow-style': 'none',
};

const ModalServiceBookingDetail = ({
  setConfirmDrawer,
  confirmDrawer,
  bookingData,
  handleGetDetailBooking,
  getListRoster,
}) => {
  const { userProfile } = useSelector(state => state.UserReducer);
  const { canManage, canView } = usePermissions();
  const canCancel = canManage('booking', 'cancel');
  const canRescheduleServiceBooking = canManage('booking', 'reschedule-service-booking');
  const canViewConsentForm = canView('booking', 'consent_form');
  const canConfirmServiceBooking = canManage('booking', 'confirm-unconfirm');
  const canCommentBooking = canManage('booking', 'comment-booking');
  const canViewClientInformation = canView('booking', 'client-information');
  const canViewComment = canView('booking', 'view_comment');
  const canStartService = canManage('booking', 'start-service-booking');
  const canCompleteService = canManage('booking', 'complete-service-booking');
  const canCheckoutService = canManage('booking', 'checkout-service-booking');
  const { timeLeft, handleUpdateTime: handleUpdateTimeCountDown } = useCountDown(null, 0); // ✅ Không chạy cho đến khi có data thực
  const { selectNewServiceBooking } = useSelector(state => state.EditServiceBookingReducer);
  const { t } = useTranslation('global');
  const { tenant } = useTenant();
  const isVND = tenant?.currency === 'VND';
  // lấy domain từ domain đang chạy vd brand-cp.komobook.com thì domain là komobook.com
  const domainAd = window.location.hostname.split('.').slice(-2).join('.');
  const userTz = momentTimeZone.tz.guess();
  const { notification } = useNotification();
  const dispatch = useDispatch();
  const [tabIndex, setTabIndex] = useState(0);
  const previousTabRef = useRef(0);
  const [paymentType, setPaymentType] = useState('pay-full');
  const [amountDebt, setAmountDebt] = useState(0);

  const { listTherapist: listTherapistReducer } = useSelector(state => {
    return state.RosterReducer;
  });
  const { serviceBookingId, bookingId } = useSelector(state => {
    return state.ServiceBookingReducer;
  });
  const { location } = useLocation();
  const [serviceBookingDetail, setServiceBookingDetail] = useState({});
  const [checked, setChecked] = useState(false);
  const booking = useMemo(() => {
    return bookingData?.booking;
  }, [bookingData?.booking]);

  const booking_id = useMemo(() => booking?.id, [booking?.id]);
  const service_bookings = useMemo(() => {
    const details = bookingData?.service_details || [];
    const idToName = {};
    details.forEach(d => {
      idToName[d.service_id] = d.name || d.service_name || '';
    });

    return (booking?.service_bookings || []).map(item => ({
      ...item,
      service_name: idToName[item.service_id] || '',
    }));
  }, [booking?.service_bookings, booking?.service_details]);

  const booking_code = useMemo(() => booking?.booking_code, [booking?.booking_code]);

  const [selectedDate, setSelectedDate] = useState(moment());
  const [cancelReason, setCancelReason] = useState(typeCancel[0].value);
  const [listTherapistAssign, setListTherapistAssign] = useState([]);
  const [durationService, setDurationService] = useState(0);
  const [beforeImages, setBeforeImages] = useState([]);
  const [afterImages, setAfterImages] = useState([]);
  const [paymentReceipt, setPaymentReceipt] = useState([]);
  const [bookingNote, setBookingNote] = useState(get(booking, 'booking_note', ''));
  const [instructions, setInstructions] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const { name } = userProfile;
  const [comment, setComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingBtn, setLoadingBtn] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  // Sort comments: newest first
  const sortedComments = useMemo(() => {
    const list = Array.isArray(booking?.comments) ? [...booking.comments] : [];
    return list.sort((a, b) => {
      const da = new Date(a?.created_at || 0).getTime();
      const db = new Date(b?.created_at || 0).getTime();
      return db - da; // descending
    });
  }, [booking?.comments]);

  // Validate URL looks like an actual image location
  const isAcceptableImageUrl = url => {
    if (!url || typeof url !== 'string') return false;
    const u = url.trim();
    if (/^(data:image\/|blob:|https?:\/\/)/i.test(u)) return true;
    // allow relative URLs with image extensions
    if (/^\//.test(u) && /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(u)) return true;
    return false;
  };

  // Normalize photos returned from BE to array of plain URL strings
  const normalizePhotos = value => {
    if (!value) return [];
    let list = [];
    try {
      if (typeof value === 'string') {
        const v = value.trim();
        if (v.startsWith('[') || v.startsWith('{')) {
          const parsed = JSON.parse(v);
          value = parsed;
        } else if (v.includes(',')) {
          list = v
            .split(',')
            .map(s => s.trim())
            .filter(isAcceptableImageUrl);
          return list;
        } else {
          return isAcceptableImageUrl(v) ? [v] : [];
        }
      }
      if (Array.isArray(value)) {
        list = value
          .map(item => {
            if (!item) return null;
            if (typeof item === 'string') return item;
            if (typeof item === 'object') {
              return item.url || item.image_url || item.path || item.src || null;
            }
            return null;
          })
          .filter(isAcceptableImageUrl);
        return list;
      }
      if (typeof value === 'object') {
        // Object with numeric keys
        const arr = Object.values(value || {});
        return arr
          .map(item =>
            typeof item === 'string' ? item : item?.url || item?.image_url || item?.path || null
          )
          .filter(isAcceptableImageUrl);
      }
      return [];
    } catch {
      return [];
    }
  };

  const locationTimezone = useMemo(() => {
    const loc = booking?.location || {};
    const directTz = loc?.timezone || loc?.time_zone || loc?.timeZone;
    if (directTz && momentTimeZone.tz.zone(directTz)) return directTz;
    const country = (loc?.address?.country || loc?.country || '').toLowerCase();
    const city = (loc?.address?.city || '').toLowerCase();
    if (country.includes('australia') || city.includes('sydney')) return 'Australia/Sydney';
    if (country.includes('vietnam') || country.includes('viet nam') || city.includes('ho chi minh'))
      return 'Asia/Ho_Chi_Minh';
    return userTz;
  }, [booking?.location, userTz]);

  const formatByLocationTz = useCallback(
    dt => {
      let m = momentTimeZone.utc(dt);
      if (!m.isValid()) {
        m = momentTimeZone.utc(dt, 'YYYY-MM-DD HH:mm:ss');
      }
      return m.tz(locationTimezone).format('HH:mm:ss DD/MM/YYYY');
    },
    [locationTimezone]
  );

  const handleGetDataForEditServiceBooking = () => {
    setTabIndex(8);
    dispatch(setServiceBookingEdit(serviceBookingDetail));
  };

  const handleRenderPaymentType = () => {
    switch (paymentType) {
      case 'pay-full':
        return (
          <PaymentCheckout
            booking={booking}
            paymentMethods={paymentMethods(t)}
            selectedPaymentMethod={selectedPaymentMethod}
            setSelectedPaymentMethod={setSelectedPaymentMethod}
            renderImageUploadFields={renderImageUploadFields}
          />
        );
      case 'pay-debt':
        return (
          <DebtPaymentCheckout
            paymentMethods={paymentMethods(t)}
            selectedPaymentMethod={selectedPaymentMethod}
            setSelectedPaymentMethod={setSelectedPaymentMethod}
            renderImageUploadFields={renderImageUploadFields}
            amountDebt={amountDebt}
            setAmountDebt={setAmountDebt}
            serviceBookingDetail={serviceBookingDetail}
            remaining={booking.balance}
          />
        );
    }
  };

  useEffect(() => {
    return () => {
      setTabIndex(0);
      setLoadingBtn(false);
    };
  }, []);

  useEffect(() => {
    return () => {
      [...beforeImages, ...afterImages, ...paymentReceipt].forEach(img => {
        if (img.url && img.url.startsWith('blob:')) {
          URL.revokeObjectURL(img.url);
        }
      });
    };
  }, [beforeImages, afterImages, paymentReceipt]);

  useEffect(() => {
    const dataService = find(
      bookingData?.booking?.service_bookings,
      service => service.id === serviceBookingId
    );
    const dataServiceDetail = find(
      bookingData?.service_details,
      service => service.id === serviceBookingId
    );
    setServiceBookingDetail({
      ...dataService,
      ...dataServiceDetail,
      aftercare: dataService?.service?.service_group?.after_care,
      precare: dataService?.service?.service_group?.precare,
    });
  }, [serviceBookingId, bookingId, bookingData]);
  console.log('serviceBookingDetail', serviceBookingDetail);

  useEffect(() => {
    if (serviceBookingDetail?.from_time) {
      setSelectedDate(moment(serviceBookingDetail.from_time));
    }
    setChecked(get(serviceBookingDetail, 'status_request') === 'Approved');
    if (serviceBookingDetail.status_request === 'Completed') {
      setTabIndex(4);
    }

    if (serviceBookingDetail && serviceBookingDetail.status_request === 'InService') {
      // chuyển đổi updated_at về múi giờ của user
      const timeStart = moment
        .tz(serviceBookingDetail.updated_at, 'UTC')
        .tz(userTz)
        .format('YYYY-MM-DD HH:mm:ss');
      // lấy duration làm service
      const duration = serviceBookingDetail.service.duration;
      handleUpdateTimeCountDown(timeStart, duration);
    }

    // Chỉ lấy ảnh từ serviceBookingDetail nếu state hiện tại rỗng (tránh ghi đè ảnh mới chụp)
    if (serviceBookingDetail.photos_before && beforeImages.length === 0) {
      const urls = normalizePhotos(serviceBookingDetail.photos_before);
      setBeforeImages(urls.map(url => ({ file: null, url })));
    }

    if (serviceBookingDetail.photos_after && afterImages.length === 0) {
      const urls = normalizePhotos(serviceBookingDetail.photos_after);
      setAfterImages(urls.map(url => ({ file: null, url })));
    }

    // Khởi tạo mảng chứa ảnh hóa đơn thanh toán (payment receipt) ở dạng {file, url}
    // - file: null (chỉ dùng khi upload mới), url: đường dẫn ảnh từ server
    let paymentReceiptImages = [];

    // Check photos_feature first
    if (serviceBookingDetail.photos_feature && serviceBookingDetail.photos_feature.length > 0) {
      paymentReceiptImages = serviceBookingDetail.photos_feature.map(photo => ({
        file: null,
        url: photo,
      }));
    }

    if (paymentReceiptImages.length > 0 && paymentReceipt.length === 0) {
      setPaymentReceipt(paymentReceiptImages);
    }

    if (
      serviceBookingDetail.status_request === 'Done' ||
      serviceBookingDetail.status_request === 'PartialPaid'
    ) {
      setInstructions(serviceBookingDetail.instructions || '');
      setBookingNote(serviceBookingDetail.booking_note || '');
      setTabIndex(5);
    }
  }, [serviceBookingDetail]);

  useEffect(() => {
    if (!serviceBookingDetail) return;
    if (serviceBookingDetail.status_request === 'Completed') setTabIndex(4);
    else if (serviceBookingDetail.status_request === 'Done') setTabIndex(5);
    else if (serviceBookingDetail.status_request === 'PartialPaid') setTabIndex(5);
    else setTabIndex(0);
  }, [serviceBookingDetail]);

  // Lưu tab trước đó khi chuyển sang tab 3 (BookingAdd)
  useEffect(() => {
    if (tabIndex !== 3) {
      previousTabRef.current = tabIndex;
    }
  }, [tabIndex]);

  useEffect(() => {
    // Chỉ reset ảnh khi chuyển sang service khác và state hiện tại rỗng
    // hoặc khi có ảnh mới từ server (tránh ghi đè ảnh user vừa xóa)
    if (serviceBookingDetail?.id) {
      const beforeUrls = normalizePhotos(serviceBookingDetail.photos_before);
      const afterUrls = normalizePhotos(serviceBookingDetail.photos_after);

      setBeforeImages(beforeUrls.map(url => ({ file: null, url })));
      setAfterImages(afterUrls.map(url => ({ file: null, url })));

      // Handle payment receipt images for service booking changes
      let paymentReceiptImages = [];

      if (serviceBookingDetail.photos_feature && serviceBookingDetail.photos_feature.length > 0) {
        const urls = normalizePhotos(serviceBookingDetail.photos_feature);
        paymentReceiptImages = urls.map(photo => ({ file: null, url: photo }));
      }

      if (paymentReceipt.length === 0 || paymentReceiptImages.length > 0) {
        setPaymentReceipt(paymentReceiptImages);
      }
    }
  }, [serviceBookingDetail?.id]);

  useEffect(() => {
    if (tabIndex === 2) {
      handleGetTherapistByLocationAndService(
        location?.id,
        serviceBookingDetail?.service_id,
        moment(serviceBookingDetail.from_time).format('YYYY-MM-DD')
      );
    }
  }, [tabIndex, serviceBookingDetail]);

  const handleGetTherapistByLocationAndService = async (locationId, serviceId, date) => {
    const res = await TherapistServices.getTherapistWithLocationAndService(
      locationId,
      date,
      serviceId
    );
    setListTherapistAssign(res);
    const resService = await Services.getDetailServices(serviceId);
    setDurationService(resService.duration);
  };

  const isCancel = serviceBookingDetail.status_request === 'Rejected';
  const isApproved = serviceBookingDetail.status_request === 'Approved';

  // Function kiểm tra booking có ít nhất 1 service Done
  const hasAtLeastOneDoneService = () => {
    return service_bookings.some(service => service.status_request === 'Done');
  };

  // Biến kiểm tra strong service_booking có ít nhất 1 service Done
  const checkStrongServiceBookingWithDoneStatus = useMemo(() => {
    if (!service_bookings || service_bookings.length === 0) {
      return 1;
    }

    return service_bookings.some(service => service.status_request === 'Done') ? 0 : 1;
  }, [service_bookings]);

  const handleCancelReasonBooking = async () => {
    // kiểm tra nếu status request của service là waiting_payment thì cancel hết
    if (serviceBookingDetail.status_request === 'WaitingPayment') {
      const res = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          status_request: 'Rejected',
          cancel_reason: cancelReason,
          updated_by: `${name} cancelled service ${serviceBookingDetail.service_name} because ${cancelReason}`,
        })
      );
      if (res.data.message === 'bookingservice update success') {
        notification({ message: 'Cancel booking successfully', severity: 'success' });
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        setTabIndex(0);
      }
    } else {
      const res = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          status_request: 'Rejected',
          cancel_reason: cancelReason,
          updated_by: `${name} cancelled service ${serviceBookingDetail.service_name} because ${cancelReason}`,
        })
      );
      if (res.data.message === 'bookingservice update success') {
        notification({ message: 'Cancel booking successfully', severity: 'success' });
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        setTabIndex(0);
      }
    }
    if (getListRoster) {
      getListRoster();
    }
  };

  const handleAssignNewTherapist = async (
    therapistId,
    fromTime,
    toTime,
    date,
    selectUndentified,
    therapistName
  ) => {
    const newStatusRequest = selectUndentified
      ? 'Undentified'
      : serviceBookingDetail.status_request === 'Undentified'
        ? 'Pending'
        : serviceBookingDetail.status_request;
    try {
      const res = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          therapist_id: therapistId,
          from_time: selectUndentified
            ? ''
            : `${date} ${moment(fromTime, 'HH:mm').format('HH:mm:ss')}`,
          to_time: selectUndentified ? '' : `${date} ${moment(toTime, 'HH:mm').format('HH:mm:ss')}`,
          status_request: newStatusRequest,
          updated_by: `${name} assigned ${serviceBookingDetail.service_name} to therapist ${therapistName} with ${selectUndentified ? 'Unschedule' : `time slot ${date} ${moment(fromTime, 'HH:mm').format('hh:mm A')}`}`,
        })
      );
      if (res.data.message === 'bookingservice update success') {
        notification({ message: 'Update booking status successfully', severity: 'success' });
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        setTabIndex(0);
        setConfirmDrawer(false);
        // Trigger fetchData in BookingIdList
        dispatch(setReset(true));
        if (getListRoster) {
          getListRoster();
        }
      }
    } catch (error) {
      // Error handling
    }
  };

  const handleEditServiceBooking = async () => {
    BookingServices.updateServiceBooking(serviceBookingDetail.id, selectNewServiceBooking).then(
      res => {
        setTabIndex(0);
        notification({
          message: 'Update service booking successfully',
          severity: 'success',
        });
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        dispatch(resetEditService());
      }
    );
  };

  const handleConfirm = async event => {
    const isUser = userProfile?.id === get(bookingData, 'booking.created_by_employee_id');
    const role = true;
    // if (checkPastDateAndNotify(serviceBookingDetail.from_time, notification)) {
    //   return;
    // }
    if (!(isUser || role)) {
      notification({
        message: 'You do not have permission to perform this action',
        severity: 'error',
      });
      return;
    } else {
      setChecked(event.target.checked);
      const approvedOrPending = event.target.checked ? 'Approved' : 'Pending';
      const res = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          status_request: approvedOrPending,
          updated_by: `${name} ${event.target.checked ? 'confirmed' : 'pending'} service ${serviceBookingDetail.service_name} to therapist ${serviceBookingDetail?.therapist?.name}`,
        })
      );
      if (res) {
        notification({
          message: 'Update booking status successfully',
          severity: 'success',
        });
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        setTabIndex(0);
        getListRoster();
      }
    }
  };

  const handleStartService = async () => {
    // if (checkPastDateAndNotify(serviceBookingDetail.from_time, notification)) {
    //   return;
    // }
    // Chỉ upload những ảnh mới (có file object)
    const newBeforeImages = beforeImages.filter(img => img.file);
    const newAfterImages = afterImages.filter(img => img.file);

    if (newBeforeImages.length > 0 || newAfterImages.length > 0) {
      const resUploadImage = await BookingServices.uploadImageForServiceBooking(
        newBeforeImages,
        newAfterImages,
        serviceBookingDetail.id
      );

      if (resUploadImage.message === 'Upload successful') {
        // Đồng bộ lại danh sách ảnh từ server ngay sau khi upload thành công
        try {
          const serverBefore = Array.isArray(resUploadImage.photos?.before)
            ? resUploadImage.photos.before
            : [];
          const serverAfter = Array.isArray(resUploadImage.photos?.after)
            ? resUploadImage.photos.after
            : [];
          setBeforeImages(serverBefore.map(url => ({ file: null, url })));
          setAfterImages(serverAfter.map(url => ({ file: null, url })));
        } catch { }

        const res = await BookingServices.updateServiceBooking(
          serviceBookingDetail.id,
          buildBasePayload({
            status_request: 'InService',
            updated_by: `${name} started service ${serviceBookingDetail.service_name}`,
          })
        );
        if (res.data.message === 'bookingservice update success') {
          handleGetDetailBooking({
            booking_id: booking_id,
          });
        }
      }
    } else {
      // Nếu không có ảnh mới, chỉ update status
      const res = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          status_request: 'InService',
          updated_by: `${name} started service ${serviceBookingDetail.service_name}`,
        })
      );
      if (res) {
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        setTabIndex(5);
      }
    }
    if (getListRoster) {
      getListRoster();
    }
  };

  const toggleDrawer = open => event => {
    if (event.type === 'keydown' && (event.key === 'Tab' || event.key === 'Shift')) {
      return;
    }
    setConfirmDrawer(open);
    if (!open) {
      setTabIndex(0);
      dispatch(getServiceBookingId(null));
      dispatch(getBookingId(null));
    }
  };

  // Hàm build payload dùng chung
  const buildBasePayload = (overrides = {}) => ({
    therapist_id: serviceBookingDetail.therapist_id,
    service_id: serviceBookingDetail.service_id,
    price: serviceBookingDetail.price,
    from_time: serviceBookingDetail.from_time,
    to_time: serviceBookingDetail.to_time,
    status_request: serviceBookingDetail.status_request,
    booking_note: serviceBookingDetail.booking_note,
    updated_by: serviceBookingDetail.updated_by,
    end_time: serviceBookingDetail.end_time,
    instructions: serviceBookingDetail.instructions,
    note: serviceBookingDetail.note,
    cancel_reason: serviceBookingDetail.cancel_reason,
    discount_amount: serviceBookingDetail.discount_amount,
    ...overrides,
  });

  // Đặt hàm renderImageUploadFields ở đây để truy cập được state
  const renderImageUploadFields = (
    beforeImage = false,
    afterImage = false,
    showPaymentReceipt = false
  ) => (
    <>
      {beforeImage && (
        <ImageUploadField
          label={t('booking.serviceBookingDetail.beforeImage')}
          files={beforeImages}
          onChange={setBeforeImages}
          cameraTitle={t('booking.serviceBookingDetail.takeBeforeImage')}
        />
      )}
      {afterImage && (
        <ImageUploadField
          label={t('booking.serviceBookingDetail.afterImage')}
          files={afterImages}
          onChange={setAfterImages}
          cameraTitle={t('booking.serviceBookingDetail.takeAfterImage')}
        />
      )}
      {showPaymentReceipt && (
        <ImageUploadField
          label={t('booking.bookingAdd.paymentReceipt')}
          files={paymentReceipt}
          onChange={setPaymentReceipt}
          cameraTitle={t('booking.serviceBookingDetail.takePaymentReceipt')}
        />
      )}
    </>
  );

  const handleUpdateServiceBooking = async tabIndex => {
    try {
      // kiểm tra xem hiện tại là mấy h và lưu nó vào to_time
      // ví dụ from_time from_time "2025-09-09 09:45:00"
      // lấy to_time là giờ mà bấm nút complete và format lại, không lấy timeLeft vì có thể giờ sẽ quá timeLeft
      // if (checkPastDateAndNotify(serviceBookingDetail.from_time, notification, true)) {
      //   return;
      // }
      const newToTime = moment().format('YYYY-MM-DD HH:mm');
      const res = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          status_request: 'Completed',
          end_time: timeLeft.toString(),
          updated_by: `${name} completed service ${serviceBookingDetail.service_name}`,
          to_time: newToTime,
        })
      );
      if (res) {
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        // setTabIndex(4);
        // setTabIndex(5);
      }
      if (getListRoster) {
        getListRoster();
      }
    } catch (error) {
      // Error handling
    }
  };

  const handleUpdateServiceBookingCheckOut = async () => {
    // if (checkPastDateAndNotify(serviceBookingDetail.from_time, notification, true)) {
    //   return;
    // }
    setLoadingBtn(true);
    try {
      const dataUpload = {
        amount: booking.balance,
        payment_method: selectedPaymentMethod,
        payment_name: 'Pay full',
      };
      const response = await BookingServices.createPaymentDebt(
        serviceBookingDetail.booking_id,
        dataUpload
      );
      if (response) {
        notification({
          message: 'Create payment debt successfully',
          severity: 'success',
        });
      }
      buildBasePayload({
        status_request: 'Done',
        instructions: instructions || '',
        updated_by: `${name} checkout service ${serviceBookingDetail.service_name} to therapist ${serviceBookingDetail?.therapist?.name}`,
      });
      const res = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          status_request: 'Done',
          instructions: instructions || '',
          updated_by: `${name} checkout service ${serviceBookingDetail.service_name} to therapist ${serviceBookingDetail?.therapist?.name}`,
        })
      );

      // Chỉ upload những ảnh mới (có file object)
      const newBeforeImages = beforeImages.filter(img => img.file);
      const newAfterImages = afterImages.filter(img => img.file);

      if (newBeforeImages.length > 0 || newAfterImages.length > 0) {
        const resUploadImage = await BookingServices.uploadImageForServiceBooking(
          newBeforeImages,
          newAfterImages,
          serviceBookingDetail.id
        );

        // Chỉ refresh data sau khi upload thành công
        if (resUploadImage.message === 'Upload successful') {
          handleGetDetailBooking({
            booking_id: booking_id,
          });
          setTabIndex(5);
        }
      } else {
        // Nếu không có ảnh mới, refresh ngay
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        setTabIndex(5);
      }
      if (getListRoster) {
        getListRoster();
      }
    } catch (error) {
      // Error handling
    }
  };

  const handleSubmitServiceBookingCheckout = async () => {
    // if (checkPastDateAndNotify(serviceBookingDetail.from_time, notification)) {
    //   return;
    // }
    if (
      serviceBookingDetail.status_request === 'Done' ||
      serviceBookingDetail.status_request === 'PartialPaid'
    ) {
      try {
        const res = await BookingServices.updateServiceBooking(
          serviceBookingDetail.id,
          buildBasePayload({
            status_request: 'Done',
            instructions: instructions || '',
            updated_by: `${name} submitted service ${serviceBookingDetail.service_name}`,
          })
        );

        // Chỉ upload những ảnh mới (có file object)
        const newPaymentReceipt = paymentReceipt.filter(img => img.file);

        if (newPaymentReceipt.length > 0) {
          const resImage = await BookingServices.uploadPaymentReceipt(
            newPaymentReceipt,
            serviceBookingDetail.id
          );
        }

        if (res) {
          handleGetDetailBooking({
            booking_id: booking_id,
          });
          notification({
            message: 'Submit successfully',
            type: 'success',
          });
          setTabIndex(0);
        }
        setConfirmDrawer(false);
      } catch (error) {
        // Error handling
      }
    }
  };
  const handleSubmitPaymentDebt = async () => {
    // if (checkPastDateAndNotify(serviceBookingDetail.from_time, notification, true)) {
    //   return;
    // }
    setLoadingBtn(true);
    const uploadImagesAfter = await BookingServices.uploadImageForServiceBooking(
      null,
      afterImages,
      serviceBookingDetail.id
    );
    const uploadImagesPaymentDebt = await BookingServices.uploadPaymentReceipt(
      paymentReceipt,
      serviceBookingDetail.id
    );
    if (uploadImagesPaymentDebt && uploadImagesAfter) {
      const dataUpload = {
        amount: amountDebt,
        payment_method: selectedPaymentMethod,
        payment_name: 'Partial Pay',
      };
      const res = await BookingServices.createPaymentDebt(
        serviceBookingDetail.booking_id,
        dataUpload
      );
      // cập nhật service booking này với status_request là PartialPaid
      const resUpdateServiceBooking = await BookingServices.updateServiceBooking(
        serviceBookingDetail.id,
        buildBasePayload({
          status_request: 'PartialPaid',
          updated_by: `${name} partially paid service ${serviceBookingDetail.service_name}`,
        })
      );
      if (resUpdateServiceBooking) {
        notification({
          message: 'Update service booking status successfully',
          severity: 'success',
        });
      }
      if (res) {
        handleGetDetailBooking({
          booking_id: booking_id,
        });
        setTabIndex(5);
      }
      if (getListRoster) {
        getListRoster();
      }
    }
  };

  // Đặt trước phần render
  const therapistActions = [
    {
      label: t('booking.serviceBookingDetail.startService'),
      show: serviceBookingDetail.status_request === 'Approved',
      onClick: handleStartService,
      disabled: beforeImages.length === 0,
      active: canStartService,
    },
    {
      label: t('booking.serviceBookingDetail.completeAndCheckout'),
      show: serviceBookingDetail.status_request === 'InService',
      onClick: () => handleUpdateServiceBooking(4),
      disabled: beforeImages.length === 0,
      extra: (
        <>
          <Typography fontSize={16} fontWeight={600}>
            {t('booking.serviceBookingDetail.inService')}
          </Typography>
          <Typography fontSize={11} fontWeight={400} color="#F36F40">
            {t('booking.serviceBookingDetail.timeLeft')} {Math.floor(timeLeft / 60)}{' '}
            {t('booking.serviceBookingDetail.minutes')}
          </Typography>
        </>
      ),
      active: canCompleteService,
    },
    {
      label:
        paymentType === 'pay-full'
          ? t('booking.serviceBookingDetail.checkout')
          : t('booking.serviceBookingDetail.partiallyPay'),
      show: serviceBookingDetail.status_request === 'Completed',
      onClick:
        paymentType === 'pay-full' ? handleUpdateServiceBookingCheckOut : handleSubmitPaymentDebt,
      disabled:
        beforeImages.length === 0 ||
        afterImages.length === 0 ||
        (Number(booking.balance) > 0 && !selectedPaymentMethod) ||
        loadingBtn,
      active: canCheckoutService,
    },
    {
      label: t('booking.serviceBookingDetail.submit'),
      show:
        serviceBookingDetail.status_request === 'Done' ||
        serviceBookingDetail.status_request === 'PartialPaid',
      onClick: handleSubmitServiceBookingCheckout,
      disabled: false,
      active: true,
    },
  ];
  const subDomain = localStorage.getItem('sub-do');
  const handleRenderContentModal = () => {
    switch (tabIndex) {
      case 0:
        return (
          <>
            <Box mx={1}>
              {!isCancel && (
                <>
                  <Divider sx={{ my: 2 }} />
                  {!booking?.consentform_links && canViewConsentForm && !isVND && (
                    <CopyableInput
                      value={`https://${subDomain}.${domainAd}/consent-form/${booking?.id}`}
                      label={t('booking.bookingAdd.consentFormLink')}
                    />
                  )}
                  {serviceBookingDetail?.status_request === 'Approved' &&
                    serviceBookingDetail?.precare &&
                    !isVND && (
                      <CopyableInput
                        value={`https://${subDomain}.${domainAd}/precare/${serviceBookingDetail?.precare}`}
                        label={t('booking.serviceBookingDetail.standardPrecareInstructions')}
                      />
                    )}
                  {booking?.consentform_links?.length > 0 && canViewConsentForm && !isVND && (
                    <DropdownConsentForm consentFormLinks={booking?.consentform_links} />
                  )}
                  {!isVND && (
                    <Typography variant="h4" fontSize={16} fontWeight={600} gutterBottom>
                      {serviceBookingDetail.consent_form_id}
                    </Typography>
                  )}
                  <Typography variant="h4" fontSize={16} fontWeight={600} gutterBottom>
                    {t('booking.serviceBookingDetail.customerNote')}
                  </Typography>
                  <div className="flex items-center gap-1 p-4 mt-2 rounded-lg border border-gray-300 text-xs font-normal whitespace-pre-line">
                    {booking?.booking_note || t('booking.serviceBookingDetail.noNote')}
                  </div>
                  {canCommentBooking && (
                    <>
                      <Typography
                        variant="h4"
                        fontSize={16}
                        fontWeight={600}
                        gutterBottom
                        marginTop={2}
                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                      >
                        {t('booking.serviceBookingDetail.addComments')}
                      </Typography>
                      <Box className="w-full flex flex-col gap-2">
                        <TextField
                          value={comment}
                          onChange={e => setComment(e.target.value)}
                          className="w-full text-base font-normal text-gray-900 bg-gray-50 rounded-lg min-h-[66px] border border-gray-300 focus:border-orange-500 outline-none transition"
                          placeholder={t('booking.serviceBookingDetail.addCommentPlaceholder')}
                          multiline
                          minRows={3}
                        />
                        {
                          <LoadingButton
                            variant="action"
                            label={t('booking.serviceBookingDetail.addComment')}
                            className="w-full mt-4"
                            loading={isLoading}
                            disabled={!comment.trim()}
                            onClick={async () => {
                              setIsLoading(true);
                              try {
                                await RosterServices.addCommentsBooking(booking.id, {
                                  comment: comment,
                                  author_id: userProfile?.id,
                                  author_type: 'admin',
                                  commenter_name: name,
                                });

                                setComment('');
                                notification({
                                  message: t('booking.serviceBookingDetail.commentUpdated'),
                                  type: 'success',
                                });
                                handleGetDetailBooking({
                                  booking_id: booking_id,
                                });
                              } finally {
                                setIsLoading(false);
                              }
                            }}
                          />
                        }
                      </Box>
                    </>
                  )}
                  {canViewComment && (
                    <>
                      {Array.isArray(sortedComments) && sortedComments.length > 0 && (
                        <div className="mt-4 space-y-4">
                          {sortedComments.map((c, idx) => (
                            <div key={idx} className="flex items-start gap-3">
                              {/* Avatar hoặc ký tự đầu */}
                              <div className="flex-shrink-0">
                                <div className="w-9 h-9 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-bold text-lg uppercase shadow">
                                  {c.commenter_name?.[0] || '?'}
                                </div>
                              </div>
                              {/* Bubble comment */}
                              <div>
                                <div className="bg-gray-100 rounded-2xl px-4 py-2 shadow-sm max-w-lg">
                                  <span className="font-semibold text-sm text-gray-900 block">
                                    {c.commenter_name}
                                  </span>
                                  <span
                                    className="ml-0 text-gray-700 text-base block"
                                    style={{ whiteSpace: 'pre-line' }}
                                  >
                                    {c.comment}
                                  </span>
                                </div>
                                <span className="ml-2 text-gray-500 text-xs">
                                  {formatByLocationTz(c.created_at)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </Box>
            {<>{renderImageUploadFields(true, false, false)}</>}
          </>
        );
      case 1:
        return (
          <Box p={3}>
            <IconButton
              onClick={() => {
                setTabIndex(0);
              }}
            >
              <ArrowLeft />
            </IconButton>
            <FormControl
              sx={{
                width: '100%',
              }}
            >
              <Typography
                color="#F36F40"
                sx={{
                  fontSize: '14px',
                  fontWeight: '500',
                }}
              >
                {t('booking.serviceBookingDetail.cancelService')}
              </Typography>
              <RadioGroup
                aria-labelledby="demo-radio-buttons-group-label"
                name="radio-buttons-group"
                value={cancelReason}
                onChange={e => {
                  setCancelReason(e.target.value);
                }}
              >
                {typeCancel.map((item, index) => {
                  return (
                    <FormControlLabel
                      key={index}
                      sx={{
                        '& .MuiTypography-root': {
                          fontWeight: '600',
                          fontSize: '16px',
                        },
                      }}
                      value={item.value}
                      control={<Radio />}
                      label={item.label}
                    />
                  );
                })}
              </RadioGroup>
            </FormControl>
            <Box textAlign={'center'}>
              <LoadingButton
                variant="action"
                label={t('booking.serviceBookingDetail.confirm')}
                loading={isLoading}
                onClick={async () => {
                  setIsLoading(true);
                  try {
                    await handleCancelReasonBooking();
                  } finally {
                    setIsLoading(false);
                  }
                }}
              />
            </Box>
          </Box>
        );
      case 2:
        return (
          <>
            <AssignNewTherapist
              serviceDetail={serviceBookingDetail}
              fromTimeServiceBooking={selectedDate.format('YYYY-MM-DD')}
              setTabIndex={setTabIndex}
              handleAssignNewTherapist={handleAssignNewTherapist}
              durationService={durationService}
            />
          </>
        );
      case 3:
        return (
          <Box>
            <BookingAdd
              setTabIndex={setTabIndex}
              previousTab={previousTabRef.current}
              onViewHistory={() => setHistoryModalOpen(true)}
            />
          </Box>
        );
      case 4:
        return (
          <Box p={1}>
            <Box my={2}>
              <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <Typography fontSize={14} color="#8E8E93">
                  {t('booking.serviceBookingDetail.totalAmount')}
                </Typography>
                <Typography fontSize={14} color="#8E8E93">
                  {formatCurrency(
                    checkStrongServiceBookingWithDoneStatus === 0 ? 0 : Number(booking.total_bill)
                  )}
                </Typography>
              </Box>
              <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <Box>
                  <Typography fontSize={14} color="#8E8E93">
                    {t('booking.bookingAdd.deposit')}
                  </Typography>
                </Box>
                <Typography fontSize={14} color="#8E8E93">
                  {formatCurrency(
                    checkStrongServiceBookingWithDoneStatus === 0
                      ? 0
                      : Number(booking.deposit_amount)
                  )}
                </Typography>
              </Box>
              <Typography fontSize={14} color="#8E8E93">
                {`(${booking.payment_method === 'pay-at-salon'
                    ? t('booking.serviceBookingDetail.payAtSalon')
                    : booking.payment_method?.charAt(0).toUpperCase() +
                    booking.payment_method?.slice(1)
                  }): ${formatCurrency(checkStrongServiceBookingWithDoneStatus === 0 ? 0 : Number(booking.deposit_amount))}`}
              </Typography>
              <Box mt={1} display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <Typography fontWeight={600} fontSize={14} color="#000000">
                  {t('booking.bookingAdd.remaining')}
                </Typography>
                <Typography fontWeight={600} fontSize={14} color="#000000">
                  {formatCurrency(booking.balance)}
                </Typography>
              </Box>
            </Box>
            {booking.balance > 0 && (
              <>
                <Box>
                  <FormControl>
                    <FormLabel id="payment-type">
                      {t('booking.serviceBookingDetail.paymentType')}
                    </FormLabel>
                    <RadioGroup
                      aria-labelledby="payment-type"
                      defaultValue={paymentType}
                      name="payment-type"
                      onChange={e => setPaymentType(e.target.value)}
                    >
                      <FormControlLabel
                        value="pay-full"
                        control={<Radio />}
                        label={t('booking.serviceBookingDetail.payFull')}
                      />
                      <FormControlLabel
                        value="pay-debt"
                        control={<Radio />}
                        label={t('booking.serviceBookingDetail.payDebt')}
                      />
                    </RadioGroup>
                  </FormControl>
                </Box>
                {handleRenderPaymentType()}
              </>
            )}
            <Typography fontSize={16} fontWeight={600} color="#8E8E93">
              {t('booking.serviceBookingDetail.customerNote')}
            </Typography>
            <div className="flex items-center gap-1 p-4 mt-2 rounded-lg border border-gray-300 text-xs font-normal whitespace-pre-line">
              {booking?.booking_note || t('booking.serviceBookingDetail.noNote')}
            </div>
            {canCommentBooking && (
              <>
                <Typography
                  variant="h4"
                  fontSize={16}
                  fontWeight={600}
                  gutterBottom
                  marginTop={2}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                >
                  {t('booking.serviceBookingDetail.addComments')}
                </Typography>
                <Box className="w-full flex flex-col gap-2">
                  <TextField
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    className="w-full text-base font-normal text-gray-900 bg-gray-50 rounded-lg min-h-[66px] border border-gray-300 focus:border-orange-500 outline-none transition"
                    placeholder={t('booking.serviceBookingDetail.addCommentPlaceholder')}
                    multiline
                    minRows={3}
                  />
                  {
                    <LoadingButton
                      variant="action"
                      label={t('booking.serviceBookingDetail.addComment')}
                      className="w-full mt-4"
                      loading={isLoading}
                      disabled={!comment.trim()}
                      onClick={async () => {
                        setIsLoading(true);
                        try {
                          await RosterServices.addCommentsBooking(booking.id, {
                            comment: comment,
                            author_id: userProfile?.id,
                            author_type: 'admin',
                            commenter_name: name,
                          });

                          setComment('');
                          notification({
                            message: t('booking.serviceBookingDetail.commentUpdated'),
                            type: 'success',
                          });
                          handleGetDetailBooking({
                            booking_id: booking_id,
                          });
                        } finally {
                          setIsLoading(false);
                        }
                      }}
                    />
                  }
                </Box>
              </>
            )}
            {canViewComment && (
              <>
                {Array.isArray(sortedComments) && sortedComments.length > 0 && (
                  <div className="mt-4 space-y-4">
                    {sortedComments.map((c, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        {/* Avatar hoặc ký tự đầu */}
                        <div className="flex-shrink-0">
                          <div className="w-9 h-9 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-bold text-lg uppercase shadow">
                            {c.commenter_name?.[0] || '?'}
                          </div>
                        </div>
                        {/* Bubble comment */}
                        <div>
                          <div className="bg-gray-100 rounded-2xl px-4 py-2 shadow-sm max-w-lg">
                            <span className="font-semibold text-sm text-gray-900 block">
                              {c.commenter_name}
                            </span>
                            <span
                              className="ml-0 text-gray-700 text-base block"
                              style={{ whiteSpace: 'pre-line' }}
                            >
                              {c.comment}
                            </span>
                          </div>
                          <span className="ml-2 text-gray-500 text-xs">
                            {formatByLocationTz(c.created_at)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            {renderImageUploadFields(true, true, false)}
          </Box>
        );
      case 5:
        return (
          <Box p={1}>
            <Box my={2}>
              <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <Typography fontSize={14} color="#8E8E93">
                  {t('booking.serviceBookingDetail.totalAmount')}
                </Typography>
                <Typography fontSize={14} color="#8E8E93">
                  {formatCurrency(Number(booking.total_bill))}
                </Typography>
              </Box>

              <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <Box>
                  <Typography fontSize={14} color="#8E8E93">
                    {t('booking.serviceBookingDetail.checkout')}
                  </Typography>
                </Box>
                <Typography fontSize={14} color="#8E8E93">
                  {formatCurrency(
                    bookingData.payment_history && bookingData.payment_history.length > 0
                      ? Number(bookingData.payment_history[0].amount)
                      : Number(booking.deposit_amount)
                  )}
                </Typography>
              </Box>
              <Typography fontSize={14} color="#8E8E93">
                {`(${booking.payment_method === 'pay-at-salon'
                    ? t('booking.serviceBookingDetail.payAtSalon')
                    : booking.payment_method?.charAt(0).toUpperCase() +
                    booking.payment_method?.slice(1)
                  }): ${formatCurrency(
                    bookingData.payment_history && bookingData.payment_history.length > 0
                      ? Number(bookingData.payment_history[0].amount)
                      : Number(booking.deposit_amount)
                  )}`}
              </Typography>

              <Box mt={1} display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <Typography fontWeight={600} fontSize={14} color="#000000">
                  {t('booking.bookingAdd.remaining')}
                </Typography>
                <Typography fontWeight={600} fontSize={14} color="#000000">
                  {formatCurrency(booking.balance)}
                </Typography>
              </Box>
            </Box>
            <Box mt={2}>
              <Typography
                color="#F36F40"
                fontWeight={700}
                fontSize={16}
                sx={{
                  textDecoration: 'underline',
                }}
                mb={1}
              >
                {t('booking.serviceBookingDetail.forSalon')}
              </Typography>
              <Typography fontSize={16} fontWeight={600} color="#8E8E93">
                {t('booking.serviceBookingDetail.customerNote')}
              </Typography>
              <div className="flex items-center gap-1 p-4 mt-2 rounded-lg border border-gray-300 text-xs font-normal whitespace-pre-line">
                {booking?.booking_note || t('booking.serviceBookingDetail.noNote')}
              </div>

              {canCommentBooking && (
                <>
                  <Typography
                    variant="h4"
                    fontSize={16}
                    fontWeight={600}
                    gutterBottom
                    marginTop={2}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                  >
                    {t('booking.serviceBookingDetail.addComments')}
                  </Typography>
                  <Box className="w-full flex flex-col gap-2">
                    <TextField
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      className="w-full text-base font-normal text-gray-900 bg-gray-50 rounded-lg min-h-[66px] border border-gray-300 focus:border-orange-500 outline-none transition"
                      placeholder={t('booking.serviceBookingDetail.addCommentPlaceholder')}
                      multiline
                      minRows={3}
                    />
                    {
                      <LoadingButton
                        variant="action"
                        label={t('booking.serviceBookingDetail.addComment')}
                        className="w-full mt-4"
                        loading={isLoading}
                        disabled={!comment.trim()}
                        onClick={async () => {
                          setIsLoading(true);
                          try {
                            await RosterServices.addCommentsBooking(booking.id, {
                              comment: comment,
                              author_id: userProfile?.id,
                              author_type: 'admin',
                              commenter_name: name,
                            });

                            setComment('');
                            notification({
                              message: t('booking.serviceBookingDetail.commentUpdated'),
                              type: 'success',
                            });
                            handleGetDetailBooking({
                              booking_id: booking_id,
                            });
                          } finally {
                            setIsLoading(false);
                          }
                        }}
                      />
                    }
                  </Box>
                </>
              )}
              {canViewComment && (
                <>
                  {Array.isArray(sortedComments) && sortedComments.length > 0 && (
                    <div className="mt-4 space-y-4">
                      {sortedComments.map((c, idx) => (
                        <div key={idx} className="flex items-start gap-3">
                          {/* Avatar hoặc ký tự đầu */}
                          <div className="flex-shrink-0">
                            <div className="w-9 h-9 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-bold text-lg uppercase shadow">
                              {c.commenter_name?.[0] || '?'}
                            </div>
                          </div>
                          {/* Bubble comment */}
                          <div>
                            <div className="bg-gray-100 rounded-2xl px-4 py-2 shadow-sm max-w-lg">
                              <span className="font-semibold text-sm text-gray-900 block">
                                {c.commenter_name}
                              </span>
                              <span
                                className="ml-0 text-gray-700 text-base block"
                                style={{ whiteSpace: 'pre-line' }}
                              >
                                {c.comment}
                              </span>
                            </div>
                            <span className="ml-2 text-gray-500 text-xs">
                              {formatByLocationTz(c.created_at)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </Box>
            <Box>
              <Typography
                color="#F36F40"
                fontWeight={700}
                fontSize={16}
                sx={{
                  textDecoration: 'underline',
                }}
                my={1}
              >
                {t('booking.serviceBookingDetail.forCustomer')}
              </Typography>
              {serviceBookingDetail?.status_request === 'Done' &&
                serviceBookingDetail?.aftercare &&
                !isVND && (
                  <CopyableInput
                    value={`https://${subDomain}.${domainAd}/aftercare/${serviceBookingDetail?.aftercare}?user=${bookingData.booking.first_name || ''}`}
                    label={t('booking.serviceBookingDetail.standardAftercareInstructions')}
                  />
                )}
            </Box>
            {renderImageUploadFields(true, true, true)}
          </Box>
        );
      case 6:
        return <></>;
      case 7:
        return (
          <EditService
            bookingData={bookingData}
            handleEditBooking={async (data, bookingId) => {
              BookingServices.editBooking(bookingId, data).then(() => {
                setTabIndex(3);
                handleGetDetailBooking({
                  booking_id: booking_id,
                });
              });
            }}
            setIndex={setTabIndex}
          />
        );
      case 8:
        return (
          <EditServiceBooking
            setTabIndex={setTabIndex}
            handleEditServiceBooking={handleEditServiceBooking}
          />
        );
    }
  };

  return (
    <Modal
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
      open={confirmDrawer}
    >
      <Box sx={style}>
        <Box
          sx={{
            py: 1,
            px: 2,
            position: 'sticky',
            top: 0,
            zIndex: 10,
            background: '#fff',
            borderBottom: '1px solid #eee',
          }}
        >
          <Typography
            variant="h3"
            fontSize={16}
            gutterBottom
            sx={{ m: 0, p: 2, pl: 0, height: '52px' }}
          >
            {serviceBookingDetail.status_request !== 'Undentified' &&
              moment(serviceBookingDetail.from_time).format('h:mma, ddd, D MMM')}
          </Typography>
          <IconButton
            aria-label="close"
            onClick={toggleDrawer(false)}
            sx={theme => ({
              position: 'absolute',
              right: 16,
              top: 16,
              color: theme.palette.grey[500],
              backgroundColor: theme.palette.grey[200],
              borderRadius: 50,
            })}
          >
            <FeatherIcon icon="x" />
          </IconButton>
        </Box>
        <Box sx={{ px: 1 }}>
          {tabIndex !== 1 &&
            tabIndex !== 2 &&
            tabIndex !== 3 &&
            tabIndex !== 8 &&
            tabIndex !== 7 && (
              <Box
                sx={{
                  border: '1px solid #8E8E93',
                  padding: '12px',
                  borderRadius: '12px',
                  marginTop: '12px',
                }}
              >
                <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
                  {serviceBookingDetail.status_request !== 'Undentified' &&
                    !isCancel &&
                    serviceBookingDetail.status_request !== 'Done' &&
                    serviceBookingDetail.status_request !== 'PartialPaid' &&
                    serviceBookingDetail.status_request !== 'InService' &&
                    serviceBookingDetail.status_request !== 'Completed' &&
                    canConfirmServiceBooking && (
                      <>
                        <SwitchConfirmedBooking checked={checked} handleConfirm={handleConfirm} />
                      </>
                    )}
                </Stack>
                <Stack
                  direction={'row'}
                  my={1}
                  justifyContent={'space-between'}
                  alignItems={'center'}
                >
                  <CardInformationRoster
                    booking={booking}
                    canViewClientInformation={canViewClientInformation}
                    handleGetDataForEditServiceBooking={handleGetDataForEditServiceBooking}
                  />
                </Stack>
                <Box
                  sx={{
                    backgroundColor: !isCancel ? '#D9C3FF' : '#D1D1D6',
                    borderLeftWidth: '3px',
                    borderLeftStyle: 'solid',
                    borderLeftColor: !isCancel ? '#624C1B' : '#DA1E28',
                    padding: '8px 6px 12px 12px',
                    position: 'relative',
                  }}
                >
                  {serviceBookingDetail.status_request !== 'Undentified' && (
                    <>
                      <Box position={'absolute'} top={10} right={5}>
                        <Box
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'flex-end',
                            gap: 0.5,
                          }}
                        >
                          <BadgeStatusRequest status={serviceBookingDetail.status_request} />
                          {serviceBookingDetail.service_deleted_at && (
                            <Typography
                              variant="caption"
                              sx={{
                                backgroundColor: '#f44336',
                                color: 'white',
                                px: 1,
                                py: 0.25,
                                borderRadius: 1,
                                fontSize: '10px',
                                fontWeight: 600,
                              }}
                            >
                              Deleted
                            </Typography>
                          )}
                        </Box>
                      </Box>

                      <Box display={'flex'} gap={1} alignItems={'center'}>
                        <Typography
                          color="#000000"
                          variant="body1"
                          fontWeight={'500'}
                          fontSize={12}
                          display={'flex'}
                          alignItems={'center'}
                          gap={0.5}
                        >
                          <Calendar size={11} />{' '}
                          {moment(serviceBookingDetail.from_time).format('hh:mm a')}
                          {/* {formatServiceTime(listFirstTherapist)} */}
                        </Typography>
                        <Typography
                          color="#000000"
                          variant="body1"
                          fontWeight={'500'}
                          fontSize={12}
                          display={'flex'}
                          alignItems={'center'}
                          gap={0.5}
                        >
                          {/* lấy thời gian from_time và to_time từ selectedEvent trỏ vào service_bookings */}
                          <Clock size={11} />
                          {caculateTotalMinutes(
                            serviceBookingDetail.from_time,
                            serviceBookingDetail.to_time
                          )}
                          m{/* {formatServiceTime(listFirstTherapist)} */}
                        </Typography>
                      </Box>
                    </>
                  )}
                  <Typography
                    fontSize={14}
                    fontWeight={500}
                    sx={{
                      textDecoration: serviceBookingDetail.service_deleted_at
                        ? 'line-through'
                        : 'none',
                      opacity: serviceBookingDetail.service_deleted_at ? 0.6 : 1,
                    }}
                  >
                    {serviceBookingDetail.service_name}
                  </Typography>
                  <Typography fontSize={11} fontWeight={400} fontStyle={'italic'}>
                    {t('booking.addNewBooking.fields.with')}{' '}
                    <Typography fontSize={14} display={'inline'}>
                      {listTherapistReducer
                        ? listTherapistReducer[serviceBookingDetail.therapist_id]?.name
                        : ''}
                    </Typography>
                  </Typography>
                  {
                    <Typography variant="body1" fontWeight={'bold'}>
                      {formatCurrency(Number(serviceBookingDetail.subtotal_after_discount))}
                    </Typography>
                  }
                </Box>
                {!isCancel &&
                  serviceBookingDetail.status_request !== 'Done' &&
                  serviceBookingDetail.status_request !== 'InService' &&
                  serviceBookingDetail.status_request !== 'Completed' &&
                  serviceBookingDetail.status_request !== 'PartialPaid' && (
                    <Box
                      display={'flex'}
                      gap={1}
                      alignItems={'center'}
                      justifyContent={'center'}
                      mt={2}
                    >
                      {canCancel && (
                        <LoadingButton
                          variant="outlined"
                          label={t('booking.serviceBookingDetail.cancel')}
                          className="px-4 py-4 min-w-[120px] rounded-[10px]"
                          loading={isLoading}
                          disabled={isApproved}
                          onClick={async () => {
                            // if (
                            //   checkPastDateAndNotify(serviceBookingDetail.from_time, notification)
                            // ) {
                            //   return;
                            // }
                            setIsLoading(true);
                            try {
                              setTabIndex(1);
                            } finally {
                              setIsLoading(false);
                            }
                          }}
                        />
                      )}

                      {!serviceBookingDetail.service_deleted_at && canRescheduleServiceBooking && (
                        <LoadingButton variant="action"
                          label={t('booking.serviceBookingDetail.reschedule')}
                          loading={isLoading}
                          disabled={isApproved}
                          onClick={async () => {
                            // if (
                            //   checkPastDateAndNotify(serviceBookingDetail.from_time, notification)
                            // ) {
                            //   return;
                            // }
                            setIsLoading(true);
                            try {
                              setSelectedDate(moment(serviceBookingDetail.from_time));
                              await handleGetTherapistByLocationAndService(
                                location?.id,
                                serviceBookingDetail?.service_id
                              );
                              setTabIndex(2);
                            } finally {
                              setIsLoading(false);
                            }
                          }}
                        />
                      )}
                    </Box>
                  )}
              </Box>
            )}
          {handleRenderContentModal()}
          {tabIndex !== 1 &&
            tabIndex !== 2 &&
            tabIndex !== 3 &&
            tabIndex !== 8 &&
            tabIndex !== 7 && (
              <CardBookingIdRoster
                getBookingIdSuccess={getBookingIdSuccess}
                setTabIndex={setTabIndex}
                service_bookings={service_bookings}
                serviceBookingDetail={serviceBookingDetail}
                booking_code={booking_code}
                bookingData={bookingData}
                bookingId={bookingId}
              />
            )}
          {tabIndex !== 3 && tabIndex !== 7 && (
            <>
              {therapistActions
                .filter(item => item.active)
                .map(
                  (action, idx) =>
                    action.show && (
                      <Box textAlign="center" key={action.label}>
                        {action.extra}
                        <LoadingButton
                          variant="action"
                          label={action.label}
                          loading={isLoading}
                          onClick={async () => {
                            setIsLoading(true);
                            try {
                              await action.onClick();
                            } finally {
                              setIsLoading(false);
                            }
                          }}
                          disabled={action.disabled}
                        />
                      </Box>
                    )
                )}
            </>
          )}
        </Box>
        {/* Modal for Booking History */}
        <ModalBookingHistory
          open={historyModalOpen}
          onClose={() => setHistoryModalOpen(false)}
          bookingId={booking_id}
          bookingCode={booking_code}
        />
      </Box>
    </Modal>
  );
};

export default ModalServiceBookingDetail;
