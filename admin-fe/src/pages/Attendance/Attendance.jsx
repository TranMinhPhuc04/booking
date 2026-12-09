import { useState, useEffect } from 'react';
import { useNotification } from '../../context/NotificationContext';
import { useLocation } from '../../context/LocationContext';
import { AttendanceServices } from '../../services';
import { useSelector } from 'react-redux';
import moment from 'moment';

export default function Attendance() {
  const { userProfile } = useSelector(state => state.UserReducer);
  const [currentTime, setCurrentTime] = useState(moment());
  const [attendanceLogs, setAttendanceLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const { notification } = useNotification();
  const { locations, location, locationId, handleChangeLocation } = useLocation();
  const isTherapist = (userProfile?.role_code || '').toLowerCase() === 'therapist';
  // Mảng times hiện tại
  const attendanceLog = attendanceLogs || [];

  // Xác định trạng thái hiện tại: số lượng times lẻ => đang check in
  const isCurrentlyCheckedIn = Array.isArray(attendanceLog) && attendanceLog.length % 2 === 1;

  // Đồng hồ: cập nhật mỗi giây
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(moment());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Kiểm tra quyền geolocation
  const checkLocationPermission = async () => {
    try {
      // Fallback cho Safari iOS (không hỗ trợ Permissions API)
      if (!navigator.permissions || !navigator.permissions.query) {
        // Trên Safari, thử getCurrentPosition với timeout ngắn để kiểm tra
        // Nhưng không hiệu quả lắm, nên cứ set true và để user thử
        setHasLocationPermission(true);
        return;
      }

      const status = await navigator.permissions.query({ name: 'geolocation' });
      setHasLocationPermission(status.state === 'granted');

      // Không gắn listener onchange để tránh watch liên tục
    } catch (e) {
      // Nếu không kiểm tra được, mặc định là false để hiển thị button
      setHasLocationPermission(false);
    }
  };

  // Kiểm tra thiết bị: chỉ cần màn hình mobile (< 1024px)
  const checkDeviceType = () => {
    try {
      // Chỉ kiểm tra screen width - nếu < 1024px thì coi là mobile/tablet
      const screenWidth = window.innerWidth || window.screen?.width || 0;
      const isMobile = screenWidth < 1024;
      setIsMobileOrTablet(isMobile);
    } catch (e) {
      setIsMobileOrTablet(false);
    }
  };

  useEffect(() => {
    checkDeviceType();
    checkLocationPermission();

    // Listen to window resize để update khi toggle mobile mode trong DevTools
    const handleResize = () => {
      checkDeviceType();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [locationId]);

  // No need to preload geolocation; we'll fetch fresh on actions

  // Theo flow mới: chỉ gọi timesheet sau khi checkin/checkout thành công
  const formatTime = date => {
    return moment(date).format('HH:mm:ss');
  };

  const formatDate = date => {
    return moment(date).format('dddd, MMMM Do, YYYY');
  };

  // Removed preloading geolocation function

  // Lấy vị trí đơn giản: chỉ trả về latitude/longitude, xử lý lỗi tối giản
  const getFreshLocationOnce = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        pos => {
          const { latitude, longitude } = pos.coords;
          resolve({ latitude, longitude });
        },
        err => {
          if (err.code === err.PERMISSION_DENIED) {
            reject(new Error('Permission denied'));
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            reject(new Error('Position unavailable'));
          } else if (err.code === err.TIMEOUT) {
            reject(new Error('Timeout'));
          } else {
            reject(new Error('Geolocation error'));
          }
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
      );
    });

  // Yêu cầu quyền vị trí: nếu prompt thì gọi geolocation để bật popup; nếu denied thì hướng dẫn người dùng
  const requestLocationPermission = async () => {
    try {
      // Fallback cho Safari iOS (không hỗ trợ Permissions API)
      if (!navigator.permissions || !navigator.permissions.query) {
        await getFreshLocationOnce();
        setHasLocationPermission(true);
        notification({ message: 'Location enabled', severity: 'success', duration: 1500 });
        return;
      }

      const status = await navigator.permissions.query({ name: 'geolocation' });
      if (status.state === 'granted') {
        setHasLocationPermission(true);
        notification({ message: 'Location already granted', severity: 'success', duration: 1500 });
      } else if (status.state === 'prompt') {
        await getFreshLocationOnce();
        setHasLocationPermission(true);
        notification({ message: 'Location enabled', severity: 'success', duration: 1500 });
        // Kiểm tra lại permission sau khi user chấp nhận
        checkLocationPermission();
      } else {
        setHasLocationPermission(false);
        notification({
          message: 'Location permission denied. Please enable it in browser settings.',
          severity: 'error',
          duration: 4000,
        });
      }
    } catch (e) {
      // Thử getCurrentPosition để trigger permission prompt
      try {
        await getFreshLocationOnce();
        setHasLocationPermission(true);
        notification({ message: 'Location enabled', severity: 'success', duration: 1500 });
      } catch (err) {
        setHasLocationPermission(false);
        notification({
          message: 'Please enable location in browser settings',
          severity: 'error',
          duration: 4000,
        });
      }
    }
  };

  // Therapist phải ở mobile; các role khác không bị giới hạn thiết bị
  const canAct = isTherapist ? isMobileOrTablet : true;

  // Helper: gọi API timesheet và setAttendanceLogs cho location hiện tại
  const fetchAndSetTimesheet = async () => {
    try {
      const res = await AttendanceServices.getTimeSheet({
        user_id: userProfile?.id,
        location_id: locationId,
      });
      // Chỉ quan tâm đến schedule
      const resultArray = Array.isArray(res?.data) ? res?.data : [];

      const scheduleOwner = resultArray.find(item => item && item.schedule) || null;
      const today = moment().format('YYYY-MM-DD');
      const todaySchedule = scheduleOwner?.schedule?.[today];
      if (todaySchedule && Array.isArray(todaySchedule.times) && todaySchedule.times.length > 0) {
        setAttendanceLogs(todaySchedule.times);
      } else {
        setAttendanceLogs([]);
      }
    } catch (err) {}
  };

  // Gọi timesheet lần đầu khi có user và location, và mỗi khi đổi location
  useEffect(() => {
    if (userProfile?.id && locationId) {
      setLoading(true);
      fetchAndSetTimesheet().finally(() => setLoading(false));
    }
  }, [userProfile?.id, locationId]);

  const handleCheckIn = async () => {
    if (!canAct) {
      notification({
        message: 'Check In is restricted to mobile devices for Therapist.',
        severity: 'warning',
        duration: 3000,
      });
      return;
    }
    try {
      setLoading(true);
      // Tự động request location permission nếu chưa có
      if (!hasLocationPermission) {
        try {
          await requestLocationPermission();
        } catch (err) {
          // Nếu request permission fail, vẫn thử get location (có thể browser tự prompt)
        }
      }

      const fresh = await getFreshLocationOnce();

      const params = {
        user_id: userProfile.id,
        location_id: locationId,
        latitude: fresh.latitude,
        longitude: fresh.longitude,
      };

      const result = await AttendanceServices.checkin(params);

      // Kiểm tra nếu có lỗi từ API
      if (result.status_code === 400) {
        notification({
          message: result.message?.message || 'Check-in failed',
          severity: 'error',
          duration: 5000,
        });
        return;
      }

      // Refresh dữ liệu từ API sau khi check-in thành công
      await fetchAndSetTimesheet();

      // Update permission state khi check-in thành công
      setHasLocationPermission(true);
      notification({
        message: `Check In successful at ${location?.name || 'Unknown Location'}!`,
        severity: 'success',
        duration: 2000,
      });
    } catch (error) {
      // Kiểm tra nếu lỗi là permission denied
      const isPermissionDenied =
        error.message?.includes('denied') ||
        error.message?.includes('User denied the request for Geolocation') ||
        error.message?.includes('PERMISSION_DENIED');

      if (isPermissionDenied) {
        setHasLocationPermission(false);
        notification({
          message: 'Location permission is required. Please enable location access.',
          severity: 'warning',
          duration: 4000,
        });
        // Tự động hỏi lại quyền
        await requestLocationPermission();
      } else {
        notification({
          message: `Check In failed: ${error.message || 'Unknown error'}`,
          severity: 'error',
          duration: 5000,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!canAct) {
      notification({
        message: 'Check Out is restricted to mobile devices for Therapist.',
        severity: 'warning',
        duration: 3000,
      });
      return;
    }
    try {
      setLoading(true);
      // Tự động request location permission nếu chưa có
      if (!hasLocationPermission) {
        try {
          await requestLocationPermission();
        } catch (err) {
          // Nếu request permission fail, vẫn thử get location (có thể browser tự prompt)
        }
      }
      const fresh = await getFreshLocationOnce();

      const params = {
        user_id: userProfile.id,
        location_id: locationId,
        latitude: fresh.latitude,
        longitude: fresh.longitude,
      };

      const result = await AttendanceServices.checkout(params);

      // Kiểm tra nếu có lỗi từ API
      if (result.status_code === 400) {
        notification({
          message: result.message?.message || 'Check-out failed',
          severity: 'error',
          duration: 5000,
        });
        return;
      }

      // Refresh dữ liệu từ API sau khi check-out thành công
      await fetchAndSetTimesheet();

      // Update permission state khi check-out thành công
      setHasLocationPermission(true);
      notification({
        message: `Check Out successful at ${location?.name || 'Unknown Location'}!`,
        severity: 'success',
        duration: 2000,
      });
    } catch (error) {
      console.error('Checkout error:', error);

      // Kiểm tra nếu lỗi là permission denied
      const isPermissionDenied =
        error.message?.includes('denied') ||
        error.message?.includes('User denied the request for Geolocation') ||
        error.message?.includes('PERMISSION_DENIED');

      if (isPermissionDenied) {
        setHasLocationPermission(false);
        notification({
          message: 'Location permission is required. Please enable location access.',
          severity: 'warning',
          duration: 4000,
        });
        // Tự động hỏi lại quyền
        await requestLocationPermission();
      } else {
        notification({
          message: `Check Out failed: ${error.message || 'Unknown error'}`,
          severity: 'error',
          duration: 5000,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Single Card Container */}
      <div className="bg-white rounded-lg">
        {/* Header */}
        <div className="text-center mb-8">
          {isTherapist && !isMobileOrTablet && (
            <div className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-2 rounded-lg">
              Therapists can clock in/out only on mobile devices.
            </div>
          )}

          {/* Location Selector - chỉ hiển thị cho therapist */}
          {isTherapist && (
            <div className="mt-4">
              <label className="block text-left text-sm font-medium text-gray-700 mb-2">
                Select Location
              </label>
              <select
                value={locationId}
                onChange={e => handleChangeLocation(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 w-full"
              >
                {locations.map(loc => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
              {!hasLocationPermission && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={requestLocationPermission}
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-orange-500 hover:bg-orange-600 text-white"
                  >
                    Enable Location
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clock */}
        <div className="text-center mb-8">
          <div className="text-xl font-mono font-bold text-orange-500 mb-4">
            {formatTime(currentTime)}
          </div>
          <div className="text-xl text-gray-600">{formatDate(currentTime)}</div>
        </div>

        {/* Attendance Log */}
        <div>
          <div className="flex flex-wrap items-center justify-between mb-4 gap-4">
            <h3 className="text-lg font-semibold text-gray-800">Attendance Log</h3>
            <div className="text-right">
              {isCurrentlyCheckedIn ? (
                <button
                  onClick={handleCheckOut}
                  disabled={loading || !canAct}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    loading || !canAct
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-gray-600 hover:bg-gray-700'
                  } text-white`}
                >
                  {loading ? 'Processing...' : 'Check Out'}
                </button>
              ) : (
                <button
                  onClick={handleCheckIn}
                  disabled={loading || !canAct}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    loading || !canAct
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-orange-500 hover:bg-orange-600'
                  } text-white`}
                >
                  {loading ? 'Processing...' : 'Check In'}
                </button>
              )}
            </div>
            <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
              {location?.name || 'No Location'}
            </span>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading attendance data...</p>
            </div>
          ) : (
            <div>
              {attendanceLog.length > 0 && (
                <div
                  className="space-y-3 overflow-y-auto scrollbar-hide h-full"
                  style={{ maxHeight: '50vh', scrollbarWidth: 'none' }}
                >
                  {[...attendanceLog].reverse().map((time, index) => (
                    <div
                      key={`${time}-${index}`}
                      className={`flex items-center justify-between border border-gray-200 rounded-lg px-4 py-3 ${
                        index % 2 === 0 ? 'bg-white' : 'bg-orange-50'
                      }`}
                    >
                      <div className="text-sm font-medium">{time}</div>
                      <div className="text-sm text-gray-500">Today</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
