import PropTypes from 'prop-types';
import { AuthWrapper } from './Wrapper';
const AuthLayout = ({ children }) => {
  return <AuthWrapper>{children}</AuthWrapper>;
};

AuthLayout.propType = {
  children: PropTypes.node.isRequired,
};

export default AuthLayout;
