import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTitle } from '../../hooks';
import { get } from 'lodash';
import { ACCESS_TOKEN, commonSettings } from '../../utils/settings';
import echo from '../../constants/echo';
import { useNavigate } from 'react-router-dom';
const Home = () => {
  const navigate = useNavigate()
  useTitle('Komo Admin Home Page');

  //state tenant from redux store
  const tenant = useSelector((state) => get(state, 'TenantReducer.tenant', {}));

  //access token
  const token = commonSettings.getStorageJson(ACCESS_TOKEN);

  //dispatch action
  const dispatch = useDispatch();


  useEffect(() => {
    // 🔍 Lấy instance WebSocket hiện tại từ Pusher
    const pusherConnection = window.Pusher?.instances?.[0]?.connection;

    if (!pusherConnection) {
      console.error('❌ Không tìm thấy WebSocket connection từ Pusher');
      return;
    }

    // ✅ Khi kết nối thành công
    pusherConnection.bind('connected', () => {
      console.log('✅ Kết nối WebSocket thành công tới Reverb');
    });


    // ⚠️ Khi có lỗi
    pusherConnection.bind('error', (err) => {
      console.error('❌ Lỗi WebSocket:', err);
    });

    // 🔁 Log trạng thái kết nối
    pusherConnection.bind('state_change', (states) => {
      console.log(`ℹ️ Trạng thái WebSocket: ${states.previous} ➜ ${states.current}`);
    });

    // 👂 Lắng nghe event từ kênh public
    echo.channel('public-updates')
      .listen('.user.notification', (e) => {
        console.log('📥 Nhận sự kiện từ Laravel:', e);
      });

    return () => {
      echo.leave('public-updates');
    };
  }, []);
  return <>
    {/* <WebSocketDebugger /> */}
  </>
};

export default Home;
