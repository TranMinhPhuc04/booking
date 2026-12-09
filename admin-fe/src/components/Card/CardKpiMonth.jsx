import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Tooltip,
  Stack,
  TextField,
  Typography,
  IconButton,
  InputAdornment,
} from '@mui/material';
import formatCurrency from '../../utils/formatCurrency';
import Autorenew from '@mui/icons-material/Autorenew';
import EditOutlined from '@mui/icons-material/EditOutlined';
import HelpOutlineOutlined from '@mui/icons-material/HelpOutlineOutlined';
import AttachMoney from '@mui/icons-material/AttachMoney';
import Percent from '@mui/icons-material/Percent';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

function formatNumberWithCommasString(value) {
  const numberWithoutCommas = String(value ?? '').replace(/,/g, '');
  if (!numberWithoutCommas) return '';
  return numberWithoutCommas.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

const CardKpiMonth = ({
  month,
  monthIndex,
  data,
  onChange,
  onSave,
  targetAmount,
  kpiId,
  onReset,
  notification,
  selectedYear,
}) => {
  // Destructure data object for cleaner access
  const { kpiAmount, kpiPercentage, reminder, locationKpiAmount } = data;
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [reminderError, setReminderError] = useState('');

  // Bắt khoảng thời gian: 1 tháng có bao nhiêu ngày theo tháng
  // Ngày hiện tại: bắt thời gian ngày hiện tại
  // Giả sử: tháng 10 có 31 ngày, ngày hiện tại là 09/10/2025
  // 31-09 =22
  // phải nhập <= 22
  const validateReminder = reminderValue => {
    if (!reminderValue || reminderValue === '') {
      return { isValid: true, message: '' };
    }

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    const currentDay = currentDate.getDate();

    // Số ngày của tháng đang chỉnh (theo selectedYear + monthIndex)
    const daysInTargetMonth = new Date(selectedYear, monthIndex, 0).getDate();

    // Xác định ngưỡng tối đa cho reminder dựa theo quá khứ/hiện tại/tương lai
    let maxAllowed = daysInTargetMonth;
    if (selectedYear < currentYear || (selectedYear === currentYear && monthIndex < currentMonth)) {
      // Tháng quá khứ: không còn ngày nào hợp lệ
      maxAllowed = 0;
    } else if (selectedYear === currentYear && monthIndex === currentMonth) {
      // Tháng hiện tại: chỉ còn những ngày còn lại trong tháng
      maxAllowed = Math.max(daysInTargetMonth - currentDay, 0);
    }

    // Chuyển reminderValue thành số
    const reminderNumber = Number(reminderValue);

    // Kiểm tra nếu reminder > ngưỡng cho phép của tháng/ năm được chọn
    if (reminderNumber > maxAllowed) {
      return {
        isValid: false,
        message: `Reminder not be greater than ${maxAllowed} days remaining for this month`,
      };
    }

    return { isValid: true, message: '' };
  };

  const [tempData, setTempData] = useState({
    ...data,
    locationKpiAmount: targetAmount,
    kpiAmount: '',
    kpiPercentage: '',
  });

  // Function to check if KPI is set
  const isKpiSet = () => {
    return kpiAmount && kpiPercentage && kpiAmount !== '' && kpiPercentage !== '';
  };

  // Function to check if month is in the past
  const isPastMonth = () => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    return (
      selectedYear < currentYear || (selectedYear === currentYear && monthIndex < currentMonth)
    );
  };

  useEffect(() => {
    setTempData(prev => ({
      ...prev,
      ...data,
      locationKpiAmount: targetAmount,
      kpiAmount: kpiAmount || '',
      kpiPercentage: kpiPercentage || '',
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kpiAmount, kpiPercentage, reminder, targetAmount]);

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setTempData(data);
    setReminderError('');
  };

  const handleSave = async () => {
    // Validate reminder field - chỉ validate nếu có nhập (optional)
    if (tempData.reminder && tempData.reminder !== '' && Number(tempData.reminder) === 0) {
      setReminderError('Number must be greater than 0');
      notification({
        message: 'Number must be greater than 0',
        severity: 'error',
        duration: 3000,
      });
      return;
    }

    // Chỉ validate reminder nếu không phải tháng quá khứ
    if (!isPastMonth()) {
      // Validate reminder theo công thức: không được vượt quá số ngày còn lại trong tháng
      const reminderValidation = validateReminder(tempData.reminder);
      if (!reminderValidation.isValid) {
        setReminderError(reminderValidation.message);
        notification({
          message: reminderValidation.message,
          severity: 'error',
          duration: 3000,
        });
        return;
      }
    }

    setReminderError('');
    setIsSaving(true);
    try {
      let ok = true;
      if (onSave) {
        ok = await onSave(monthIndex, {
          locationKpiAmount: tempData.locationKpiAmount,
          kpiPercentage: tempData.kpiPercentage,
          kpiAmount: String(tempData.kpiAmount).replace(/,/g, ''),
          reminder: tempData.reminder === '' ? '' : tempData.reminder,
        });
      }
      // Chỉ cập nhật state cục bộ sau khi lưu thành công
      if (ok) {
        onChange(monthIndex, 'locationKpiAmount', tempData.locationKpiAmount);
        onChange(monthIndex, 'kpiPercentage', tempData.kpiPercentage);
        onChange(monthIndex, 'kpiAmount', tempData.kpiAmount);
        onChange(monthIndex, 'reminder', tempData.reminder === '' ? '' : tempData.reminder);
        setIsEditing(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const calculateAmount = percentage => {
    if (targetAmount === 0) return;
    return (targetAmount * Number(percentage || 0)) / 100;
  };

  const calculatePercentage = amount => {
    const numberAmount = String(amount || '').replace(/,/g, '');
    if (!numberAmount || targetAmount === 0) return '';
    return ((Number(numberAmount) / targetAmount) * 100).toFixed(2);
  };

  // Error message for KPI amount <= 0
  const kpiAmountNumeric = Number(
    String((isEditing ? tempData.kpiAmount : kpiAmount) || '')
      .replace(/,/g, '')
      .trim()
  );
  const kpiAmountError =
    isEditing && String(isEditing ? tempData.kpiAmount : kpiAmount).length > 0 && kpiAmountNumeric <= 0
      ? 'Amount must be greater than 0'
      : '';

  const handleChange = (field, value) => {
    if (field === 'kpiPercentage') {
      const newAmount = calculateAmount(value);
      setTempData(prev => ({
        ...prev,
        kpiPercentage: value,
        kpiAmount: formatNumberWithCommasString(newAmount.toString()),
      }));
    } else if (field === 'kpiAmount') {
      const formattedValue = formatNumberWithCommasString(value);
      const newPercentage = calculatePercentage(formattedValue);
      setTempData(prev => ({
        ...prev,
        kpiAmount: formattedValue,
        kpiPercentage: newPercentage,
      }));
      // Clear error when user starts typing KPI amount
      if (reminderError) {
        setReminderError('');
      }
    } else if (field === 'reminder') {
      // Clear error when user starts typing
      if (reminderError) {
        setReminderError('');
      }
      setTempData(prev => ({ ...prev, [field]: value }));
    } else {
      setTempData(prev => ({ ...prev, [field]: value }));
    }
  };

  // Function to check if KPI Target by Sale is valid for saving
  const isKpiTargetValid = () => {
    const kpiAmountNumeric = Number(
      String(tempData.kpiAmount || '')
        .replace(/,/g, '')
        .trim()
    );
    return Number.isFinite(kpiAmountNumeric) && kpiAmountNumeric > 0;
  };

  return (
    <Card variant="outlined" sx={{ borderRadius: 2, bgcolor: '#fafafa' }}>
      <CardContent>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                border: '1px solid #E9EAEB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isKpiSet() ? (
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: '#4CAF50',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircleOutlineIcon sx={{ fontSize: 20 }} />
                </Box>
              ) : (
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: '#A4A7AE',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 600,
                    lineHeight: 1,
                  }}
                >
                  {monthIndex}
                </Box>
              )}
            </Box>
            <Typography variant="subtitle1" fontWeight={600} color="text.primary">
              {month}
            </Typography>
          </Stack>
          {!isEditing && (
            <IconButton size="small" onClick={handleEdit}>
              <EditOutlined sx={{ color: '#A4A7AE' }} fontSize="small" />
            </IconButton>
          )}
        </Stack>

        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" fontWeight={600} color="text.secondary">
              KPI Target by Location
            </Typography>
            <TextField
              fullWidth
              size="small"
              value={formatCurrency(targetAmount)}
              InputProps={{ readOnly: true }}
              sx={{
                mt: 1,
                '& .MuiInputBase-root': { bgcolor: '#FAFAFA' },
                '& fieldset': { borderColor: '#D5D7DA' },
              }}
            />
          </Box>

          <Box>
            <Typography variant="caption" fontWeight={600} color="text.secondary">
              KPI Target by Sale
            </Typography>
            <TextField
              fullWidth
              size="small"
              value={isEditing ? tempData.kpiAmount : kpiAmount}
              onChange={e => handleChange('kpiAmount', e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Enter amount"
              error={!!kpiAmountError}
              helperText={kpiAmountError}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ mr: 0, ml: -1 }}>
                    <AttachMoney sx={{ fontSize: 18, color: '#A4A7AE' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Typography variant="body2" color="text.secondary">
                        {isEditing ? tempData.kpiPercentage : kpiPercentage}
                      </Typography>
                      <Percent sx={{ fontSize: 18, color: '#A4A7AE' }} />
                    </Stack>
                  </InputAdornment>
                ),
                readOnly: !isEditing,
              }}
              sx={{
                mt: 1,
                '& .MuiInputBase-input': { pl: 0 },
                '& .MuiOutlinedInput-adornedStart': { pl: 0 },
                '& .MuiInputBase-root': isEditing ? { bgcolor: '#FFFFFF' } : {},
                '& .MuiFormHelperText-root': {
                  textAlign: 'left',
                  marginLeft: 0,
                },
              }}
            />
          </Box>

          <Box sx={{ mt: kpiAmountError ? '0 !important' : 0 }}>
            <Typography variant="caption" fontWeight={600} color="text.secondary">
              Reminder (Days)
            </Typography>
            <TextField
              fullWidth
              size="small"
              type="text"
              value={isEditing ? tempData.reminder : reminder}
              onChange={e => {
                const value = e.target.value;

                // Chỉ cho phép nhập số nguyên dương, không cho phép chữ cái, dấu trừ, dấu chấm và ký tự đặc biệt
                if (!/^\d*$/.test(value)) {
                  return;
                }

                handleChange('reminder', value);

                // Chỉ validate real-time nếu không phải tháng quá khứ
                if (!isPastMonth()) {
                  // Validate real-time theo công thức
                  const reminderValidation = validateReminder(value);
                  if (!reminderValidation.isValid) {
                    setReminderError(reminderValidation.message);
                  } else {
                    setReminderError('');
                  }
                } else {
                  // Tháng quá khứ: clear error
                  setReminderError('');
                }
              }}
              placeholder="Enter days"
              error={!!reminderError}
              helperText={reminderError}
              disabled={isEditing && isPastMonth()}
              sx={{
                mt: 1,
                '& .MuiInputBase-root': isEditing ? { bgcolor: '#FFFFFF' } : {},
                '& .MuiFormHelperText-root': {
                  textAlign: 'left',
                  marginLeft: 0,
                  fontSize: '10px',
                },
                ...(isPastMonth() && {
                  '& .MuiInputBase-root': {
                    cursor: 'not-allowed',
                  },
                  '& .MuiInputBase-input': {
                    cursor: 'not-allowed',
                  },
                }),
              }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip
                      title={
                        isPastMonth()
                          ? 'It is not allowed to edit reminders for previous months.'
                          : 'Enter the number of reminder days before the end of the month. The number of reminder days cannot exceed the number of days remaining in the month.'
                      }
                      placement="top"
                      arrow
                    >
                      <HelpOutlineOutlined
                        sx={{ fontSize: 18, color: '#A4A7AE', cursor: 'help' }}
                      />
                    </Tooltip>
                  </InputAdornment>
                ),
                readOnly: !isEditing || (isEditing && isPastMonth()),
              }}
            />
          </Box>

          {isEditing && (
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={1}
              pt={1}
            >
              {/* Reset - chỉ hiển thị khi có KPI ID, đặt bên trái */}
              {kpiId ? (
                <Button
                  size="small"
                  onClick={() => onReset(kpiId)}
                  sx={{
                    color: '#F05123',
                    fontWeight: 600,
                    textTransform: 'none',
                    height: 44,
                    px: 1.5,
                    borderRadius: 1,
                  }}
                  startIcon={<Autorenew sx={{ color: '#F05123' }} />}
                >
                  Reset
                </Button>
              ) : (
                <div /> // Placeholder để giữ layout
              )}

              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleCancel}
                  sx={{
                    color: '#414651',
                    fontWeight: 600,
                    borderColor: '#D5D7DA',
                    '&:hover': { borderColor: '#D5D7DA', bgcolor: 'transparent' },
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  disabled={isSaving || !isKpiTargetValid()}
                  onClick={handleSave}
                  sx={{
                    fontWeight: 600,
                    bgcolor: '#F36F40',
                    '&:hover': { bgcolor: '#E55D2E' },
                    '&:disabled': { bgcolor: '#E5E7EB', color: '#9CA3AF' },
                  }}
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </Button>
              </Stack>
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

export default CardKpiMonth;