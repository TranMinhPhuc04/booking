import { Chip } from '@mui/material';
import { Check, DollarSign, X } from 'feather-icons-react';
import React from 'react';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import InServiceIcon from '../Icons/InServiceIcon';
import iconWaiting from './../../assets/icon/iconWaiting.png';
import iconDone from './../../assets/icon/iconDone.png';
import iconConfirmed from './../../assets/icon/iconConfirmed.png';
import iconCancel from './../../assets/icon/iconCancel.png';
import iconInService from './../../assets/icon/iconInService.png';
import iconPaymentDue from './../../assets/icon/iconPaymentDue.png';
import iconCompleted from './../../assets/icon/iconComplete.png';
import iconQuestion from './../../assets/icon/iconQuestion.png';
import iconExpired from './../../assets/icon/iconExpired.png';

const BadgeStatusRequest = ({ status }) => {
  //'Pending','Approved','Rejected','AnyTherapist','Done','WaitingPayment'
  const handleRenderBadgeStatusRequest = () => {
    switch (status) {
      // tạo các case status với các giá trị được comment ở trên
      case 'Pending':
        return (
          <>
            <Chip
              avatar={<img src={iconWaiting} width={10} height={10} alt="iconWaiting" />}
              label="Awaiting"
              variant="filled"
              size="small"
              sx={{
                border: '1px solid #391039',
                px: 1,
                fontStyle: 'italic',
                color: '#391039',
                background: '#FFDC52',
                fontSize: '12px',
                fontWeight: '600',
              }}
            />
          </>
        );
      case 'Approved':
        return (
          <>
            <Chip
              avatar={<img width={10} height={10} src={iconConfirmed} alt="iconConfirmed" />}
              label="Confirmed"
              color="success"
              variant="filled"
              size="small"
              sx={{
                border: '1px solid #391039',
                px: 1,
                fontStyle: 'italic',
                fontWeight: 600,
                color: '#391039',
                background: '#6AE6FF',
                borderRadius: '4px',
              }}
            />
          </>
        );
      case 'Rejected':
        return (
          <Chip
            avatar={<X size={18} />}
            label="Cancelled"
            size="small"
            sx={theme => ({
              '& .feather': {
                color: 'white',
              },
              backgroundColor: '#DA1E28',
              fontSize: '12px',
              fontWeight: '600',
              px: 1,
              color: 'white',
              borderColor: theme.palette.grey[500],
              fontStyle: 'italic',
            })}
          />
        );
      case 'AnyTherapist':
        return (
          <>
            <Chip
              avatar={<img src={iconWaiting} width={10} height={10} alt="iconWaiting" />}
              label="Awaiting"
              color="success"
              variant="filled"
              size="small"
              sx={{
                borderWidth: '2px',
                px: 1,
                fontStyle: 'italic',
                borderColor: '#391039',
                background: '#F36F40',
                fontSize: '12px',
                fontWeight: '600',
                color: 'white',
                '& .feather': {
                  color: 'white',
                },
              }}
            />
          </>
        );
      case 'Done':
        return (
          <>
            <Chip
              avatar={<Check />}
              label="Done"
              color="success"
              variant="filled"
              size="small"
              sx={{
                borderWidth: '2px',
                px: 1,
                fontStyle: 'italic',
                borderColor: '#391039',
                background: '#34C759',
                fontSize: '12px',
                fontWeight: '600',
                color: 'white',
                '& .feather': {
                  color: 'white',
                },
              }}
            />
          </>
        );
      case 'WaitingPayment':
        return (
          <>
            <Chip
              avatar={<AttachMoneyIcon color="#391039" fontSize="small" />}
              label="Pending"
              variant="filled"
              size="small"
              sx={{
                px: 1,
                fontStyle: 'italic',
                border: '1px solid #391039',
                color: '#391039',
                background: '#FFAF46',
                fontSize: '12px',
                fontWeight: '600',
              }}
            />
          </>
        );
      case 'InService':
        return (
          <>
            <Chip
              avatar={<InServiceIcon />}
              label="In Service"
              variant="filled"
              size="small"
              sx={{
                px: 1,
                fontStyle: 'italic',
                border: '1px solid rgba(0, 0, 0, 0.50)',
                color: '#391039',
                background: '#C4AAFF',
                fontSize: '12px',
                fontWeight: '600',
              }}
            />
          </>
        );
      case 'Completed':
        return (
          <>
            <Chip
              avatar={
                <DollarSign
                  color="white"
                  style={{
                    color: 'white',
                  }}
                />
              }
              label="Completed"
              variant="filled"
              size="small"
              sx={{
                px: 1,
                fontStyle: 'italic',
                border: '1px solid rgba(0, 0, 0, 0.50)',
                color: 'white',
                background: '#FF55CC',
                fontSize: '12px',
                fontWeight: '600',
              }}
            />
          </>
        );
      case 'Undentified':
        return (
          <>
            <Chip
              avatar={<img src={iconQuestion} width={11} height={11} alt="iconQuestion" />}
              label="Unscheduled"
              variant="filled"
              size="small"
              sx={{
                px: 1,
                fontStyle: 'italic',
                border: '1px solid rgba(0, 0, 0, 0.50)',
                color: 'white',
                background: '#8E8E93',
                fontSize: '12px',
                fontWeight: '600',
              }}
            />
          </>
        );
      case 'Expired':
        return (
          <>
            <Chip
              avatar={<img src={iconExpired} width={11} height={11} alt="iconQuestion" />}
              label="Expired"
              variant="filled"
              size="small"
              sx={{
                px: 1,
                fontStyle: 'italic',
                border: '1px solid #391039',
                color: '#391039',
                background: '#FFAF46',
                fontSize: '12px',
                fontWeight: '600',
              }}
            />
          </>
        );
      case 'PartialPaid':
        return (
          <>
            <Chip
              avatar={<DollarSign color="white" style={{ color: 'white' }} />}
              label="Partially Paid"
              variant="filled"
              size="small"
              sx={{
                px: 1,
                fontStyle: 'italic',
                border: '1px solid #1976d2',
                color: 'white',
                background: '#9D87FF', // Tailwind blue-400
                fontSize: '12px',
                fontWeight: '600',
              }}
            />
          </>
        );
      default:
    }
  };

  return <>{handleRenderBadgeStatusRequest()}</>;
};

export default BadgeStatusRequest;
