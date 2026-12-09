import { styled } from '@mui/material/styles';
import Button from '@mui/material/Button';
import { Box, Checkbox, Radio } from '@mui/material';

// 🔧 Custom Styled Container
export const CheckboxContainer = styled(Box)({
  display: 'flex',
  height: '48px',
  alignItems: 'center',
  gap: '12px',
  alignSelf: 'stretch',
});

// 🔧 Custom Styled Checkbox
export const CustomCheckbox = styled(Checkbox)({
  color: '#ccc', // màu khi chưa chọn
  '&.Mui-checked': {
    color: '#F36F40', // màu khi chọn
  },
  transform: 'scale(1.4)',
});

export const modalBookingStyle = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  bgcolor: 'background.paper',
  boxShadow: 24,
  maxHeight: '80vh',
  width: { xs: '375px', sm: '375px', md: '450px' },
  overflowY: 'auto',
  '&::-webkit-scrollbar': {
    display: 'none',
  },
  msOverflowStyle: 'none',
};

export const ButtonContainer = styled(Box)({
  display: 'flex',
  padding: '16px 24px 48px 24px',
  alignItems: 'center',
  justifyContent: 'center',
});

export const CustomButton = styled(Button)(({ radius, bgColor, boxShadow }) => ({
  display: 'flex',
  width: '220px',
  height: '48px',
  padding: '16px',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '4px',
  borderRadius: radius || '10px',
  background: bgColor || 'var(--Neutral-4, #AEAEB2)',
  boxShadow: boxShadow || '0px 1px 2px 1px rgba(7, 71, 163, 0.08)',
  textTransform: 'none',
  color: '#fff',
  '&:hover': {
    opacity: 0.9,
  },
}));

export const primaryTypographyStyle = {
  fontSize: '22px',
  fontStyle: 'normal',
  fontWeight: '600',
  lineHeight: '33px',
  color: '#000',
};

export const normalTypographyStyle = {
  fontSize: '16px',
  fontStyle: 'normal',
  fontWeight: '600',
  lineHeight: '24px',
  color: '#000',
};

export const secondTypographyStyle = {
  fontFamily: 'Poppins',
  fontSize: '14px',
  fontStyle: 'normal',
  fontWeight: '500',
  lineHeight: '21px',
  color: '#000',
  '&.Mui-focused': {
    color: 'inherit', // hoặc màu đen cụ thể như '#000000'
  },
};

export const thirdTypographyStyle = {
  fontSize: '12px',
  fontStyle: 'normal',
  fontWeight: '400',
  lineHeight: '18px',
  color: '#6D6D6D',
};

export const fieldStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  alignSelf: 'stretch',
};

export const formLabelStyle = {
  fontSize: '18px',
  lineHeight: 1.5,
  color: '#000',
  padding: '0 24px',
  width: '100%',
};

export const calendarStyle = {
  m: 0,
  width: '100%',
  maxHeight: 'none',
  height: '100%',
  '& .MuiPickersCalendarHeader-root': {
    margin: 0,
    padding: 0,
    height: '68px',
    '& .MuiPickersFadeTransitionGroup-root': {
      ...normalTypographyStyle,
    },
    '& .MuiButtonBase-root': {
      padding: 0,
      justifyContent: 'end',
      '& .MuiSvgIcon-root': {
        width: '24px',
        height: '24px',
      },
    },
  },
  '& .MuiPickersSlideTransition-root': {
    overflow: 'visible',
  },
  '& .MuiDayCalendar-root': {
    height: '350px',
    '& .MuiDayCalendar-monthContainer': {
      display: 'flex',
      flexDirection: 'column',
      gap: '7px',
      padding: '10px 0',
      borderBottom: '1px solid #E5E5E5',
      borderTop: '1px solid #E5E5E5',
    },
    '& .MuiDayCalendar-header, & .MuiDayCalendar-weekContainer': {
      width: '100%',
      justifyContent: 'space-between',
      padding: '0 16px',
    },
    '& .MuiDayCalendar-weekContainer .MuiButtonBase-root': {
      height: '44px',
      width: '44px',
      '&.Mui-selected': {
        background: '#F36F40',
      },
    },
    '& .MuiDayCalendar-header': {
      '& .MuiTypography-root': {
        width: '44px',
        height: '44px',
      },
    },
  },
};

export const CustomRadio = styled(Radio)({
  width: '24px',
  height: '24px',
  padding: '2px',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  color: '#ccc', // màu khi chưa chọn
  '&.Mui-checked': {
    color: '#F36F40', // màu khi chọn
  },
});
