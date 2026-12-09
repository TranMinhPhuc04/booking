import { useEffect } from 'react';
import echo from '../../constants/echo'; // Đường dẫn tới echo.js

const WebSocketDebugger = () => {
  useEffect(() => {
    // ✅ Kiểm tra kết nối socket
    const socket = window.Pusher.instances[0].connection;
    console.log('📦 Danh sách Pusher instances:', window.Pusher.instances);
    if (socket) {
        console.log('⛳ Trạng thái socket hiện tại:', socket.state); // connected / connecting
      
        socket.bind('connected', () => {
          console.log('✅ Kết nối WebSocket thành công');
        });
        socket.bind('error', (err) => {
          console.error('❌ WebSocket error:', err);
        });
        socket.bind('state_change', (states) => {
          console.log(`ℹ️ WebSocket state: ${states.previous} -> ${states.current}`);
        });
      }
      
    if (socket) {
      socket.bind('connected', () => {
        console.log('✅ Kết nối WebSocket thành công');
      });

      socket.bind('error', (err) => {
        console.error('❌ WebSocket error:', err);
      });

      socket.bind('state_change', (states) => {
        console.log(`ℹ️ WebSocket state: ${states.previous} -> ${states.current}`);
      });
    } else {
      console.warn('⚠️ Không tìm thấy socket instance');
    }

    // Lắng nghe event
    const channel = echo.channel('public-updates');
    console.log('📡 Đã đăng ký channel public-updates:', channel);
    
    channel.listen('.user.notification', (e) => {
      console.log('🎯 Nhận từ Reverb:', e);
    });
    channel.listen('.booking.created', payload => {
        console.log('📢 Nhận booking mới:', payload);
        // Xử lý hiển thị notification hoặc cập nhật state
    });

    // Cleanup khi component unmount
    return () => {
      echo.leave('public-updates');
    };
  }, []);

  return <p>Đang kiểm tra kết nối tới Reverb WebSocket...</p>;
};

export default WebSocketDebugger;