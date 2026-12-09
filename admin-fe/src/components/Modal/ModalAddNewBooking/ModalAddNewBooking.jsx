import { Box, Modal } from '@mui/material';
import { useFormik } from 'formik';
import React, { useEffect, useState } from 'react';

import AddNewBookingContent from './AddNewBookingContent';
import BookingSuccesfulContent from './BookingSuccesfulContent';
import AddServiceContent from './AddServiceContent';
import { useSelector } from 'react-redux';
import { BookingServices } from '../../../services/Booking.services';
import moment from 'moment';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 448,
  bgcolor: 'background.paper',
  boxShadow: 24,
  borderRadius: '22px',
  p: 2,
  maxHeight: '90vh',
  overflowY: 'auto',
  '&::-webkit-scrollbar': {
    display: 'none',
  },
  '-ms-overflow-style': 'none',
};

const ModalAddNewBooking = ({ open, handleClose }) => {
  const { location, appointmentTime, tabIndexAddNewBooking, listServiceBooking } = useSelector(
    (state) => state.BookingReducer
  );
  const totalAmount = listServiceBooking.reduce((acc, item) => acc + item.price, 0);

  const { values, handleChange, setValues, handleSubmit } = useFormik({
    initialValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      location_id: '',
      appointment_time: '',
      // booking_note: "",
    },
    onSubmit: async (values) => {
      // xử lí map lại listServiceBooking bỏ thuộc tính service_name
      const therapists = listServiceBooking.map((item) => ({
        therapist_id: item.therapist_id,
        service_id: item.service_id,
        price: item.price,
        from_time: item.from_time,
        to_time: item.to_time,
        status_request: 'Approved',
      }));
      // get tenant from settings
      const tenant = commonSettings.getStorageJson('tenant');
      // lấy domain từ domain đang chạy vd brand-cp.komobook.com thì domain là komobook.com
      const domainAd = window.location.hostname.split('.').slice(-2).join('.');
      const data = {
        ...values,
        therapists,
        deposit_amount: 0,
        success_url: `https://${tenant.domain}.${domainAd}/payment-booking-success`,
        cancel_url: `https://${tenant.domain}.${domainAd}/payment-booking-unsuccess`,
        amount: totalAmount,
      };
      // const data = {
      //   "first_name": "Nguyen",
      //   "last_name": "Van A",
      //   "email": "a.nguyen@example.com",
      //   "phone": "+84123456789",
      //   "appointment_time": "2025-05-20T14:00:00+07:00",
      //   "location_id": "0be0ee2f-1a36-443b-b668-41ce3289a21e",
      //   "therapists": [
      //     {
      //       "therapist_id": "0be0ee2f-1a36-443b-b668-41ce3289a21e",
      //       "service_id": "9ebbc6af-d8a9-444d-b99e-dbb64456e152",
      //       "price": 500000,
      //       "from_time": "2025-05-20T14:00:00+07:00",
      //       "to_time": "2025-05-20T15:00:00+07:00",
      //       "status_request": "WaitingPayment"
      //     }
      //   ],
      //   "deposit_amount": 100000,
      //   "amount": 500000,
      //   "success_url": "https://your-domain.com/success",
      //   "cancel_url": "https://your-domain.com/cancel"
      // }

      // const newData = {
      //   "first_name": "Len",
      //   "last_name": "Mathis",
      //   "email": "keleqycijo@mailinator.com",
      //   "phone": "+1 (465) 492-5126",
      //   "location_id": "9edec1b9-9bb3-47d0-a478-0b03e197d509",
      //   "appointment_time": "2025-05-14T10:00:00+07:00",
      //   "therapists": [
      //     {
      //       "therapist_id": "5fb8ddaa-aacd-42f6-b554-72cc41a1ee8c",
      //       "service_id": "9ebbc82a-5241-443a-90af-63bcb2e59512",
      //       "price": 895,
      //       "from_time": "2025-05-14T09:00:00+07:00",
      //       "to_time": "2025-05-14T11:00:00+07:00",
      //       "status_request": "WaitingPayment"
      //     }
      //   ],
      //   "deposit_amount": 0,
      //   "success_url": "https://your-domain.com/success",
      //   "cancel_url": "https://your-domain.com/cancel",
      //   "amount": 895
      // }
      const res = await BookingServices.createBooking(data);
    },
  });

  useEffect(() => {
    if (location) {
      setValues({ ...values, location_id: location.id });
    }
  }, [location]);

  useEffect(() => {
    if (appointmentTime) {
      // format lại appointment_time thành 2025-05-20T14:00:00+07:00
      const newAppointmentTime = moment(appointmentTime).format('YYYY-MM-DDTHH:mm:ssZ');
      setValues({ ...values, appointment_time: newAppointmentTime });
    }
  }, [appointmentTime]);

  const renderTabContent = () => {
    switch (tabIndexAddNewBooking) {
      case 0:
        return (
          <AddNewBookingContent
            onSubmitFormik={handleSubmit}
            valuesFormik={values}
            handleChangeFormik={handleChange}
          />
        );
      case 1:
        return <AddServiceContent />;
      case 2:
        return <BookingSuccesfulContent type={'new-booking'} />;
      default:
        return null;
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={style}>{renderTabContent()}</Box>
    </Modal>
  );
};

export default ModalAddNewBooking;
