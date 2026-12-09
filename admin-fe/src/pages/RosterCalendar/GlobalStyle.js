import { createGlobalStyle } from 'styled-components';
import { styled } from '@mui/material/styles';
import { LinearProgress, linearProgressClasses } from '@mui/material';

const GlobalStyle = createGlobalStyle`
  @media (max-width: 768px) {
    .rbc-events-container .rbc-event {
      max-width: 200px !important;
    }
  }
  .rbc-event {
    padding: 6px !important;
    overflow: hidden;
    border-radius: 6px;
    font-size: 12px;
    line-height: 1.2;
    border-radius: 0px;
    z-index: 50;
    width: 200px !important;
  }

  .rbc-event.cancel {
    width: 100% !important;
  }

  .rbc-event.rejected {
    z-index: 30;
  }

  .rbc-current-time-indicator {
    background-color: #F05123;
    height: 2px;
  }

  .rbc-event-label {
    display: none;
  }

  .rbc-time-gutter {
    z-index: 99 !important;
  }

  .rbc-row-content {
    display: none;
  }

  .rbc-day-slot .rbc-time-slot {
    border-top: 1px solid #D4D4D4;
    z-index: 40;
  }

  .rbc-timeslot-group {
    min-height: 60px !important;
  }

  .rbc-time-header-content {
    min-width: 700px !important;
  }

  .rbc-day-slot {
    min-width: 700px !important;
  }

  .rbc-day-slot .rbc-timeslot-group {
    min-width: 700px !important;
  }
  .rbc-event-content {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    width: 100%;
  }
  .rbc-today {
    background-color: unset;
  }
  .rbc-day-slot .rbc-events-container {
    margin-right: 0px;
  }

  .rbc-time-slot:hover {
    background-color: rgb(246, 139, 70,0.4);
  }
  .rbc-event:focus {
    outline: none;
  }
`;

const BorderLinearProgress = styled(LinearProgress)(({ theme }) => ({
  height: 10,
  borderRadius: 5,
  [`&.${linearProgressClasses.colorPrimary}`]: {
    backgroundColor: theme.palette.grey[400],
    ...theme.applyStyles('dark', {
      backgroundColor: theme.palette.grey[800],
    }),
  },
  [`& .${linearProgressClasses.bar}`]: {
    borderRadius: '22px 0 0 22px',
    backgroundColor: '#C5FE1A',
    ...theme.applyStyles('dark', {
      backgroundColor: '#C5FE1A',
    }),
  },
}));

export { GlobalStyle, BorderLinearProgress };
