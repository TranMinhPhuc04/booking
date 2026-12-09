import React from 'react'
import depositIcon from '../../assets/svg/card-status-booking/deposit.svg'
import notesIcon from '../../assets/svg/card-status-booking/notes.svg'
import arrivedIcon from '../../assets/svg/card-status-booking/arrived.svg'
import payInFullIcon from '../../assets/svg/card-status-booking/pay-in-full.svg'
import formatCurrency from '../../utils/formatCurrency'
import moment from 'moment'

// Status Configuration
const STATUS_CONFIG = {
  awaiting: {
    bgColor: '#FEF7C3',
    borderColor: '#FAC515',
    statusText: 'AWAITING',
    statusTextColor: '#E04F16',
    statusBadgeBorder: '#EF682033',
  },
  confirmed: {
    bgColor: '#D1E9FF',
    borderColor: '#53B1FD',
    statusText: 'CONFIRMED',
    statusTextColor: '#1570EF',
    statusBadgeBorder: '#2E90FA33',
  },
  inservice: {
    bgColor: '#ECE9FE',
    borderColor: '#A48AFB',
    statusText: 'IN SERVICE',
    statusTextColor: '#7839EE',
    statusBadgeBorder: '#7839EE33',
  },
  completed: {
    bgColor: '#FCE7F6',
    borderColor: '#F670C7',
    statusText: 'COMPLETED',
    statusTextColor: '#DD2590',
    statusBadgeBorder: '#DD259033',
  },
  done: {
    bgColor: '#DCFAE6',
    borderColor: '#47CD89',
    statusText: 'DONE',
    statusTextColor: '#47CD89',
    statusBadgeBorder: '#07945533',
  },
  busytime: {
    bgColor: '#E9EAEB',
    borderColor: '#A4A7AE',
    statusText: 'OFF',
    statusTextColor: '#697586',
    statusBadgeBorder: '#69758633',
  }
}

const CardStatusBooking = ({
  status = 'awaiting',
  customerName = '',
  description,
  fromTime,
  serviceName = '',
  price = '$150',
  hasDeposit = false,
  hasNotes = false,
  hasArrived = false,
  hasPaidFull = false,
  duration = '',
  className = '',
  onClick,
}) => {

  const config = STATUS_CONFIG[status] || STATUS_CONFIG.awaiting

  const handleClick = () => {
    if (onClick) {
      onClick()
    }
  }



  const isDoneStatus = status === 'done'
  const isBusyStatus = status === 'busytime'

  return (
    <div
      className={`relative w-[95%] h-full rounded-md cursor-pointer ${className}`}
      style={{
        backgroundColor: config.bgColor,
        border: `1px solid ${config.borderColor}`,
        borderTop: `3px solid ${config.borderColor}`,
        cursor: isBusyStatus ? 'not-allowed' : 'pointer',
      }}
      onClick={isBusyStatus ? null : handleClick}
      role="button"
      tabIndex={0}
      aria-label={`Booking card: ${customerName} - ${status}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleClick()
        }
      }}
    >
      {/* Event Wrapper */}
      {/* Booking Ticket */}
      <div
        className="h-full rounded-[6px] flex flex-col"
        style={{
          backgroundColor: config.bgColor,
          padding: isDoneStatus || status === 'completed' ? '6px 8px' : '4px 8px',
        }}
      >
        <div className="flex justify-between items-start" style={{ gap: '4px' }}>
          {/* Customer Name, Time and Service */}
          <div className="flex flex-col" style={{ gap: '2px' }}>
            {/* Customer Name and Time */}
            {/* Icons Group */}
            {!isDoneStatus && <div className="flex items-center justify-between" style={{ gap: '4px' }}>
              {hasDeposit && (
                <div className="flex items-center">
                  <img src={depositIcon} alt="Deposit" width="16" height="16" />
                </div>
              )}
              {hasNotes && (
                <div className="flex items-center">
                  <img src={notesIcon} alt="Notes" width="16" height="16" />
                </div>
              )}
              {hasArrived && status === 'confirmed' && (
                <div className="flex items-center">
                  <img src={arrivedIcon} alt="Arrived" width="16" height="16" />
                </div>
              )}
              {hasPaidFull && status === 'done' && (
                <div className="flex items-center">
                  <img src={payInFullIcon} alt="Paid in full" width="16" height="16" />
                </div>
              )}
              {/* Status Badge and Icons */}
              <div className="flex items-center justify-between" style={{ gap: '4px' }}>
                {/* Status Badge */}
                <div
                  className="flex items-center justify-center"
                  style={{
                    backgroundColor: config.statusBadgeBg,
                    borderTop: `1px solid ${config.statusBadgeBorder}`,
                    borderBottom: `1px solid ${config.statusBadgeBorder}`,
                    height: '12px',
                    padding: '0 2px',
                  }}
                >
                  <span
                    className="uppercase"
                    style={{
                      color: config.statusTextColor,
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '8px',
                      fontWeight: 700,
                      lineHeight: '12px',
                      letterSpacing: '0.075em',
                    }}
                  >
                    {config.statusText}
                  </span>
                </div>
              </div>
            </div>}

            <div className="flex items-center" style={{ gap: '3px' }}>
              <span
                style={{
                  color: '#414651',
                  fontSize: '12px',
                  fontWeight: 400,
                  lineHeight: '18px',
                }}
              >
                {/* {formatTimeRange()} */}
                {moment(fromTime).format("HH:mm")} - {duration}'
              </span>
              <span
                style={{
                  color: '#181D27',
                  fontSize: '12px',
                  fontWeight: 500,
                  lineHeight: '18px',
                }}
              >
                {customerName}
              </span>
            </div>

            {/* Service Name and Price */}
            <span
              style={{
                color: '#535862',
                fontSize: '12px',
                fontWeight: 400,
                lineHeight: '18px',
              }}
            >
              {isBusyStatus ? description : `${serviceName} - ${formatCurrency(price)}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CardStatusBooking