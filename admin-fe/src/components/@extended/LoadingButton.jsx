import PropTypes from 'prop-types';
import { motion } from 'framer-motion';

const LoadingButton = ({
  children,
  loading = false,
  disabled = false,
  variant = 'contained',
  size = 'medium',
  color = 'orange',
  className = '',
  onClick,
  type = 'button',
  fullWidth = false,
  label,
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeClasses = {
    small: 'px-3 py-1.5 text-sm',
    medium: 'px-4 py-2 text-sm',
    large: 'px-6 py-3 text-base',
  };

  const colorClasses = {
    orange: {
      contained: 'bg-orange-500 hover:bg-orange-600 focus:ring-orange-500 text-white',
      outlined: 'border border-orange-500 text-orange-500 hover:bg-orange-50 focus:ring-orange-500',
      text: 'text-orange-500 hover:bg-orange-50 focus:ring-orange-500',
      action:
        'bg-[#F36F40] hover:bg-[#E55A2E] focus:ring-[#F36F40] text-white font-semibold text-base leading-6 px-4 py-4 min-w-[120px] rounded-[10px]',
    },
  };

  const widthClass = fullWidth ? 'w-full' : '';

  const buttonClasses = `${baseClasses} ${sizeClasses[size]} ${colorClasses[color][variant]} ${widthClass} ${className}`;

  const handleClick = e => {
    if (!loading && !disabled && onClick) {
      onClick(e);
    }
  };

  return (
    <motion.button
      type={type}
      className={buttonClasses}
      disabled={disabled || loading}
      onClick={handleClick}
      whileHover={!disabled && !loading ? { scale: 1.02 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.98 } : {}}
      {...props}
    >
      {loading && (
        <motion.div
          className="mr-2"
          animate={{ rotate: 360 }}
          transition={{
            duration: 1,
            repeat: Number.POSITIVE_INFINITY,
            ease: 'linear',
          }}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </motion.div>
      )}
      {label || children}
    </motion.button>
  );
};

LoadingButton.propTypes = {
  children: PropTypes.node,
  label: PropTypes.string,
  loading: PropTypes.bool,
  disabled: PropTypes.bool,
  variant: PropTypes.oneOf(['contained', 'outlined', 'text', 'action']),
  size: PropTypes.oneOf(['small', 'medium', 'large']),
  color: PropTypes.oneOf(['orange']),
  className: PropTypes.string,
  onClick: PropTypes.func,
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  fullWidth: PropTypes.bool,
};

export default LoadingButton;
