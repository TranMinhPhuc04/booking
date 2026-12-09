import React from 'react';
import iconDone from './../../assets/icon/iconDone.png';
import iconWaiting from './../../assets/icon/iconWaiting.png';
import iconCancel from './../../assets/icon/iconCancel.png';
import iconConfirmed from './../../assets/icon/iconConfirmed.png';
import iconInService from './../../assets/icon/iconInService.png';
import iconPaymentDue from './../../assets/icon/iconPaymentDue.png';
import iconCompleted from './../../assets/icon/iconComplete.png';
import iconExpired from './../../assets/icon/iconExpired.png';
import iconPaid from './../../assets/icon/iconPaid.png';
const BadgeStatusRequestIcon = ({ status }) => {
  //'Pending','Approved','Rejected','AnyTherapist','Done','WaitingPayment'
  const handleRenderBadgeStatusRequest = () => {
    switch (status) {
      // tạo các case status với các giá trị được comment ở trên
      case 'Pending':
        return <img width={20} height={20} src={iconWaiting} alt="iconWaiting" />;
      case 'Approved':
        return <img width={20} height={20} src={iconConfirmed} alt="iconConfirmed" />;
      case 'Rejected':
        return <img width={20} height={20} src={iconCancel} alt="iconCancel" />;
      case 'AnyTherapist':
        return <img width={20} height={20} src={iconWaiting} alt="iconWaiting" />;
      case 'Done':
        return <img width={20} height={20} src={iconDone} alt="iconDone" />;
      case 'WaitingPayment':
        return <img width={20} height={20} src={iconPaymentDue} alt="iconPaymentDue" />;
      case 'PartialPaid':
        return <img width={20} height={20} src={iconPaid} alt="iconPaid" />;
      case 'InService':
        return <img width={20} height={20} src={iconInService} alt="iconInService" />;
      case 'Completed':
        return <img width={20} height={20} src={iconCompleted} alt="iconCompleted" />;
      case 'Expired':
        return <img width={20} height={20} src={iconExpired} alt="iconExpired" />;
    }
  };

  return <>{handleRenderBadgeStatusRequest()}</>;
};
export default BadgeStatusRequestIcon;
