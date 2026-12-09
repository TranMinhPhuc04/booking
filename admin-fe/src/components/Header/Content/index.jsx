// material-ui
import useMediaQuery from '@mui/material/useMediaQuery';

// project import
import Search from './Search';
import Profile from './Profile';
import Notification from './Notification';
// ==============================|| HEADER - CONTENT ||============================== //

export default function HeaderContent() {
  const downLG = useMediaQuery((theme) => theme.breakpoints.down('lg'));

  return (
    <>
      {!downLG && <Search />}
      <Notification />
      {!downLG && <Profile />}
    </>
  );
}
