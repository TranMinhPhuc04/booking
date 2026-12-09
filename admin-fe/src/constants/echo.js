import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

window.Pusher = Pusher;

const echo = new Echo({
  broadcaster: 'pusher',
  key: 'bmmtzmpre5bjacdvjahv',
  wsHost: '103.196.239.15',
  wsPort: 6001,
  cluster: 'mt1',
  forceTLS: false,
  encrypted: false,
  enabledTransports: ['ws'],
  disableStats: true,  logToConsole: true // 👉 bật debug log
});
export default echo;