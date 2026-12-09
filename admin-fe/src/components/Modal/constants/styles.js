// Các màu sắc chung trong ứng dụng
export const colors = {
  primary: '#F05123',
  primaryLight: '#F0512310',
  primaryLighter: '#F0512320',
  border: '#D1D1D6',
  text: {
    secondary: '#6D6D6D',
  },
  background: {
    staff1: '#E6FBFB',
    staff2: '#F3EEFF',
    avatar: '#FF9B6A',
  },
};

// Nút xác nhận chung cho các modal
export const confirmButton = {
  backgroundColor: 'orange.main',
  color: 'white',
  padding: '6px 25px',
  borderRadius: '10px',
  fontWeight: '600',
  fontSize: '16px',
  minWidth: '120px',
  boxShadow: '0px 1px 2px 1px rgba(7, 71, 163, 0.08)',
  '&:hover': {
    backgroundColor: 'orange.main',
  },
};

// Phần tiêu đề của modal
export const modalHeader = {
  borderBottom: `1px solid ${colors.border}`,
  paddingBottom: '10px',
  width: '80%',
};

// Style cho select box
export const selectWrapper = {
  backgroundColor: 'white',
  borderRadius: '12px',
  '& .MuiOutlinedInput-notchedOutline': {
    border: `1px solid ${colors.border}`,
  },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: colors.primary,
  },
  '& .MuiSelect-select': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px',
  },
};

// Style chung cho typography
export const typography = {
  title: {
    fontSize: '16px',
    fontWeight: '500',
  },
  subtitle: {
    fontSize: '14px',
    color: colors.text.secondary,
  },
  small: {
    fontSize: '11px',
    fontWeight: '500',
  },
  tiny: {
    fontSize: '8px',
    textAlign: 'center',
    display: 'block',
  },
};

// Style cho accordion
export const accordion = {
  wrapper: {
    boxShadow: 'none',
    '&:before': {
      display: 'none',
    },
    marginBottom: 1,
    borderRadius: '12px !important',
    overflow: 'hidden',
  },
  summary: {
    '& .MuiAccordionSummary-content': {
      margin: '12px 0',
    },
  },
  details: {
    padding: '16px',
  },
};
