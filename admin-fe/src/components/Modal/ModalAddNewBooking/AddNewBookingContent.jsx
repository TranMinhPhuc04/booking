import { Box, Typography, TextField, Divider, Stack, InputAdornment, Switch } from '@mui/material';
import FeatherIcon, { MinusCircle, PlusCircle } from 'feather-icons-react';
import React, { useState } from 'react';
import InputWithLabel from '../../Input/InputWithLabel';
import { useDispatch, useSelector } from 'react-redux';
import moment from 'moment';
import { setTabIndexAddNewBooking } from '../../../store/reducers/booking.reducer';
const styleSubHeading = {
  fontSize: '16px',
  fontWeight: 400,
  lineHeight: '24px',
  color: 'black',
};

const styleSubHeading3 = {
  fontSize: '14px',
  fontWeight: 500,
  lineHeight: '21px',
};

const styleCaption = {
  fontSize: '12px',
  fontWeight: 400,
  lineHeight: '18px',
  color: '#6D6D6D',
};

const AddNewBookingContent = ({ valuesFormik, handleChangeFormik, onSubmitFormik }) => {
  const dispatch = useDispatch()
  const { location, appointmentTime, listServiceBooking, listTherapistByServiceGroupId } = useSelector((state) => state.BookingReducer);
  // State demo cho các trường, có thể thay bằng formik hoặc react-hook-form sau
  const [saveContact, setSaveContact] = useState(false);
  return (
    <form onSubmit={onSubmitFormik}>
      <Typography
        fontSize={34}
        lineHeight={'51px'}
        id="modal-modal-title"
        variant="h6"
        component="h2"
        fontWeight={600}
      >
        New Appointment
      </Typography>
      <Divider />
      <Box mt={2}>
        <Typography sx={styleSubHeading}>{location.name}</Typography>
        <Typography sx={styleCaption}>
          {location.address.street}, {location.address.state}, {location.address.city},{' '}
          {location.address.country}
        </Typography>
      </Box>
      <Box my={2}>
        <Typography sx={styleSubHeading3}>
          {moment(appointmentTime).format('dddd DD MMM, YYYY')}
        </Typography>
        <Typography sx={styleSubHeading3}>{moment(appointmentTime).format('HH:mm a')}</Typography>
        <Typography sx={styleCaption}>with Mia Taylor</Typography>
      </Box>
      <InputWithLabel
        value={valuesFormik.first_name}
        labelContent={'Customer first name'}
        placeholder={'Enter First Name'}
        name={'first_name'}
        handleChangeFormik={handleChangeFormik}
      />
      <InputWithLabel
        value={valuesFormik.last_name}
        labelContent={'Customer last name'}
        placeholder={'Enter Last Name'}
        name={'last_name'}
        handleChangeFormik={handleChangeFormik}
      />
      <InputWithLabel
        value={valuesFormik.phone}
        labelContent={'Phone number'}
        placeholder={'Enter Phone Number'}
        name={'phone'}
        handleChangeFormik={handleChangeFormik}
      />
      <Stack
        direction="row"
        alignItems="center"
        mb={2}
        display={'flex'}
        justifyContent={'space-between'}
      >
        <Typography fontSize={14} mr={1}>
          Save contact
        </Typography>
        <Switch
          checked={saveContact}
          onChange={(e) => setSaveContact(e.target.checked)}
          size="small"
        />
      </Stack>
      <InputWithLabel
        value={valuesFormik.email}
        labelContent={'Email address'}
        placeholder={'Enter Email'}
        name={'email'}
        handleChangeFormik={handleChangeFormik}
      />
      <InputWithLabel
        disabled={true}
        labelContent={'Services'}
        placeholder={'Select service'}
        iconStartAdornment={<PlusCircle />}
        onClickLayout={() => dispatch(setTabIndexAddNewBooking(1))}
      />
      {/* Demo 1 service đã chọn */}

      {listServiceBooking.map((item, index) => {
        const therapist = listTherapistByServiceGroupId.find((therapist) => therapist.id === item.therapist_id)
        return <>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <MinusCircle icon="activity" size={24} />
              <Box>
                <Typography fontWeight={500} fontSize={14}>
                  {item.service_name}
                </Typography>
                <Typography sx={styleCaption}>{moment(therapist.from_time).format('HH:mm')} - {moment(therapist.to_time).format('HH:mm')} with {therapist.name}</Typography>
              </Box>
            </Stack>
            <Typography fontWeight={500} fontSize={14}>
              ${item.price}
            </Typography>
          </Stack>
        </>
      })}

      <Divider sx={{ my: 2 }} />
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography sx={styleSubHeading3} color="#6D6D6D">
          Deposit
        </Typography>
        <Typography sx={styleSubHeading3} color="#6D6D6D">
          $0
        </Typography>
      </Stack>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography fontSize={16} fontWeight={700}>
          Total
        </Typography>
        <Typography fontWeight={700} fontSize={16}>
          ${listServiceBooking.reduce((acc, item) => acc + item.price, 0)}
        </Typography>
      </Stack>
      <Divider sx={{ my: 2 }} />
      <Typography fontWeight={600} fontSize={15} mb={1}>
        Booking notes
      </Typography>
      <TextField
        fullWidth
        multiline
        minRows={2}
        placeholder="Peanut allergy."
        variant="outlined"
        size="small"
        sx={{ mb: 2 }}
      />
      <Typography fontWeight={600} fontSize={15} mb={1}>
        Add comments
      </Typography>
      <TextField
        fullWidth
        multiline
        minRows={2}
        placeholder="Lorem Ipsum"
        variant="outlined"
        size="small"
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <FeatherIcon icon="edit" size={18} />
            </InputAdornment>
          ),
        }}
      />

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mt: 2,
        }}
      >
        <Box>
          <Typography>Deposit</Typography>
          <Typography fontWeight={700} fontSize={16}>
            $400.00
          </Typography>
        </Box>
        <button
          style={{
            border: 'none',
            padding: '16px 32px',
            background: '#F36F40',
            fontWeight: 600,
            color: 'white',
            borderRadius: '12px',
            fontSize: '16px',
            lineHeight: '24px',
            fontWeight: 600,
          }}
        >
          Create a booking
        </button>
      </Box>
    </form>
  );
};

export default AddNewBookingContent;
