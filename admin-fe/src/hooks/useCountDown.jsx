import { useEffect, useState, useRef, useCallback } from 'react';

// Hook đếm ngược - Optimized để tránh re-render không cần thiết
const useCountDown = (startTime, duration) => {
  const [currentStartTime, setCurrentStartTime] = useState(startTime);
  const [currentDuration, setCurrentDuration] = useState(duration);
  const [result, setResult] = useState({
    isOvertime: false,
    timeLeft: duration * 60,
    overtime: 0,
  });
  const intervalRef = useRef(null);
  const lastUpdateRef = useRef({ timeLeft: duration * 60, isOvertime: false, overtime: 0 });

  // Hàm cập nhật lại startTime và duration
  const handleUpdateTime = useCallback((newStartTime, newDuration) => {
    setCurrentStartTime(newStartTime);
    setCurrentDuration(newDuration);
  }, []);

  useEffect(() => {
    // Không chạy countdown nếu không có startTime hợp lệ
    if (!currentStartTime || currentDuration <= 0) {
      return;
    }

    // Chuyển currentStartTime sang Date theo local timezone
    const start = new Date(currentStartTime.replace(/-/g, '/'));
    const end = new Date(start.getTime() + currentDuration * 60 * 1000);

    const update = () => {
      const now = new Date();
      let newResult;

      if (now < end) {
        const timeLeft = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
        newResult = {
          isOvertime: false,
          timeLeft,
          overtime: 0,
        };
      } else {
        const overtime = Math.floor((now.getTime() - end.getTime()) / 1000);
        newResult = {
          isOvertime: true,
          timeLeft: 0,
          overtime,
        };
      }

      // Chỉ update state khi có thay đổi thực sự
      const lastUpdate = lastUpdateRef.current;
      if (
        newResult.isOvertime !== lastUpdate.isOvertime ||
        newResult.timeLeft !== lastUpdate.timeLeft ||
        newResult.overtime !== lastUpdate.overtime
      ) {
        lastUpdateRef.current = newResult;
        setResult(newResult);
      }
    };

    update();
    intervalRef.current = setInterval(update, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [currentStartTime, currentDuration]);

  // Cleanup khi component unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return { ...result, handleUpdateTime };
};

export default useCountDown;
