//'Pending','Approved','Rejected','AnyTherapist','Done','WaitingPayment'
export const colorStatusRequest = status => {
  switch (status) {
    // tạo các case status với các giá trị được comment ở trên
    case 'Pending':
      return '#FFEEAC';
    case 'Approved':
      return '#BEF4FF';
    case 'Rejected':
      return '#AEAEB2';
    case 'AnyTherapist':
      return '#FFDC52';
    case 'Done':
      return '#CBEED4';
    case 'WaitingPayment':
      return '#FFCD93';
    case 'InService':
      return '#D3D7FF';
    case 'Completed':
      return '#F9DFFF';
    case 'PartialPaid':
      return '#CEE0FF';
    default:
      return '#FFEEAC';
  }
};
