import { Box, Button, IconButton, TextField, Typography } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useFormik } from 'formik';
import BadgeStatusRequest from '../Badge/BadgeStatusRequest';
import moment from 'moment';
import { useSelector } from 'react-redux';
import { Edit2 } from 'feather-icons-react';
import { Cancel } from '@mui/icons-material';
import AccordionServiceGroup from '../Accordion/Sales/AccordionServiceGroup';
import { useDispatch } from 'react-redux';
import { Services } from '../../services';
import {
  resetAllEdit,
  resetDataEdit,
  setListServiceBookingEdit,
  setSelectServiceBookingEdit,
  setSelectServiceBookingUpdate,
} from '../../store/reducers/editServiceBooking.reducer';
import { setSelectServiceGroup } from '../../store/reducers/booking.reducer';
import AccordionTherapistEdit from './AccordionTherapistEdit';
import useDebounce from '../../hooks/useDebounce';
import { BookingServices } from '../../services/Booking.services';

const EditService = ({ bookingData, setIndex, handleEditBooking }) => {
  const dispatch = useDispatch();
  const { listTherapist: listTherapistReducer } = useSelector(state => state.RosterReducer);
  console.log(listTherapistReducer)
  const { listServiceBookingEdit, selectServiceBookingEdit, selectServiceBookingUpdate } =
    useSelector(state => state.EditServiceBookingReducer);

  const [searchService, setSearchService] = useState('');
  const debouncedSearchService = useDebounce(searchService, 400);

  const { location } = useSelector(state => state.BookingReducer);
  const [changeLayoutIndex, setChangeLayoutIndex] = useState(0);
  const [listServiceSelected, setListServiceSelected] = useState([]);

  const handleGetServiceGroupByLocationId = async () => {
    const res = await Services.getServiceGroupByLocationId(location?.value, {
      therapist_id: '',
    });
    dispatch(setSelectServiceGroup(res));
  };

  useEffect(() => {
    dispatch(resetAllEdit());
    handleGetServiceGroupByLocationId();
    // add field isEdit to every item
    const newListServiceBookingEdit = bookingData.booking.service_bookings.map(item => ({
      ...item,
      isEdit: false,
    }));
    dispatch(setListServiceBookingEdit(newListServiceBookingEdit));
    return () => {
      setIndex(0);
    };

  }, []);

  useEffect(() => {
    if (debouncedSearchService) {
      Services.getAllServiceWithParams({
        keyword: debouncedSearchService,
      }).then(res => {
        setListServiceSelected(res.data.data.data.services);
      });
    }
  }, [debouncedSearchService]);

  useEffect(() => {
    setValues({
      first_name: bookingData?.booking.first_name,
      last_name: bookingData?.booking.last_name,
      email: bookingData?.booking.email,
      phone: bookingData?.booking.phone,
      booking_note: bookingData?.booking.booking_note,
    });
  }, []);
  const { setValues, handleSubmit, values } = useFormik({
    initialValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      booking_note: '',
    },
    onSubmit: async values => {
      const dataPayload = {
        customer: { ...values },
        services: listServiceBookingEdit.map((item) => {
          return {
            "service_booking_id": item.id,
            "service_id": item.service_id,
            "status_request": item.status_request,
            "from_time": item.from_time,
            "discount_amount": item.discount_amount,
            "deposit_amount": item.deposit_amount
          }
        }),
      };
      handleEditBooking(dataPayload, bookingData.booking.id).then(() => {
        dispatch(resetAllEdit());
      });
    },
  });

  switch (changeLayoutIndex) {
    case 0:
      return (
        <Box p={2} component={'form'} onSubmit={handleSubmit}>
          <Typography fontWeight={600} fontSize={16}>
            Edit Service Booking
          </Typography>
          {listServiceBookingEdit?.map(service => {
            return (
              <Box
                key={service.id}
                sx={{
                  border: service.isEdit ? "1px solid red" : '1px solid black',
                  px: 2,
                  py: 1,
                  marginBottom: 2,
                  borderRadius: 2,
                }}
              >
                <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                  <BadgeStatusRequest status={service.status_request} />
                  {service.status_request !== 'Rejected' && service.status_request !== "Approved" && service.status_request !== "Done" && service.status_request !== "InService" && service.status_request !== "Completed" && service.status_request !== "Undentified" && service.status_request !== "Expired" && service.status_request !== "PartialPaid" &&
                    < Edit2
                      onClick={() => {
                        setChangeLayoutIndex(1);
                        dispatch(
                          setSelectServiceBookingEdit(service),
                        );
                      }}
                      fontSize={10}
                    />
                  }
                </Box>
                <Typography>{service.service.name}</Typography>
                <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                  <Typography>
                    {moment(service.from_time).format('hh:mm a')} * {service.service.duration}{' '}
                    minutes
                  </Typography>
                  <Typography>{service.service.price}</Typography>
                </Box>
                <Box>
                  <Typography>{listTherapistReducer[service.therapist_id]?.name}</Typography>
                </Box>
              </Box>
            );
          })}
          <Box>
            <Typography fontWeight={600} fontSize={16}>
              Customer name
            </Typography>
            <TextField
              sx={{
                width: '100%',
              }}
              value={values.first_name}
              onChange={e => setValues({ ...values, first_name: e.target.value })}
            />
            <Typography fontWeight={600} fontSize={16}>
              Phone number
            </Typography>
            <TextField
              sx={{
                width: '100%',
              }}
              value={values.phone}
              onChange={e => setValues({ ...values, phone: e.target.value })}
            />
            <Typography fontWeight={600} fontSize={16}>
              Email
            </Typography>
            <TextField
              sx={{
                width: '100%',
              }}
              value={values.email}
              onChange={e => setValues({ ...values, email: e.target.value })}
            />
            <Typography fontWeight={600} fontSize={16}>
              Booking note
            </Typography>
            <TextField
              sx={{
                width: '100%',
              }}
              value={values.booking_note}
              onChange={e => setValues({ ...values, booking_note: e.target.value })}
            />
          </Box>
          <Box mt={2}>
            <Button
              type='submit'
              sx={{
                width: '100%',
              }}
              variant="contained"
            >
              Update Booking
            </Button>
          </Box>
        </Box>
      );
    case 1:
      return (
        <Box>
          <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography fontWeight={600} fontSize={18}>
              Edit service
            </Typography>
            <IconButton
              onClick={() => {
                setChangeLayoutIndex(0);
              }}
            >
              <Cancel />
            </IconButton>
          </Box>
          <Box>
            <Typography fontWeight={600} fontSize={16}>
              Change service
            </Typography>
            <TextField
              sx={{
                width: '100%',
              }}
              value={
                selectServiceBookingUpdate
                  ? selectServiceBookingUpdate.serviceName
                  : selectServiceBookingEdit?.service?.name
              }
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                setChangeLayoutIndex(2);
              }}
            />
          </Box>
          <Box>
            <Typography fontWeight={600} fontSize={16}>
              Discount Amount($)
            </Typography>
            <TextField
              value={selectServiceBookingEdit?.discount_amount}
              onChange={e => {
                const inputValue = e.target.value;
                let numericValue = Number(inputValue);
                if (Number.isNaN(numericValue)) {
                  numericValue = 0;
                }
                if (numericValue < 0) {
                  numericValue = 0;
                }
                const maxPrice = selectServiceBookingUpdate
                  ? Number(selectServiceBookingUpdate.price || 0)
                  : Number((selectServiceBookingEdit?.service?.price ?? selectServiceBookingEdit?.price) || 0);
                if (numericValue > maxPrice) {
                  numericValue = maxPrice;
                }
                dispatch(
                  setSelectServiceBookingEdit({
                    ...selectServiceBookingEdit,
                    discount_amount: numericValue,
                  })
                );
              }}
            />
          </Box>
          <Box display={"flex"} alignItems={"center"}>
            <Box>
              <Typography fontWeight={600} fontSize={16}>
                Current Deposit Amount($)
              </Typography>
              <TextField
                value={selectServiceBookingEdit?.deposit_amount ? selectServiceBookingEdit?.deposit_amount : 0}
                disabled={true}
              />
            </Box>
            <Box>
              <Typography fontWeight={600} fontSize={16}>
                Add More Deposit Amount($)
              </Typography>
              <TextField
                type="number"
                inputProps={{ min: 0, step: '0.01' }}
                value={(selectServiceBookingUpdate?.new_deposit_amount ?? selectServiceBookingEdit?.new_deposit_amount) ?? ''}
                onChange={(e) => {
                  const rawValue = e.target.value;
                  if (rawValue === '') {
                    if (selectServiceBookingUpdate) {
                      dispatch(
                        setSelectServiceBookingUpdate({
                          ...selectServiceBookingUpdate,
                          new_deposit_amount: '',
                        })
                      );
                    } else {
                      dispatch(
                        setSelectServiceBookingEdit({
                          ...selectServiceBookingEdit,
                          new_deposit_amount: '',
                        })
                      );
                    }
                    return;
                  }

                  let numericValue = Number(rawValue);
                  if (Number.isNaN(numericValue)) {
                    return;
                  }
                  if (numericValue < 0) {
                    numericValue = 0;
                  }
                  if (selectServiceBookingUpdate) {
                    dispatch(
                      setSelectServiceBookingUpdate({
                        ...selectServiceBookingUpdate,
                        new_deposit_amount: numericValue,
                      })
                    );
                  } else {
                    dispatch(
                      setSelectServiceBookingEdit({
                        ...selectServiceBookingEdit,
                        new_deposit_amount: numericValue,
                      })
                    );
                  }
                }}
              />
            </Box>
          </Box>
          <Box className="bg-gray-100 p-2 rounded-md mt-2">
            <Typography>Current Service Details</Typography>
            <Typography>{selectServiceBookingEdit.service.name}</Typography>
            <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
              <Typography>
                {moment(selectServiceBookingEdit.from_time).format('hh:mm a')} *{' '}
                {selectServiceBookingEdit.service.duration} minutes
              </Typography>
              <Typography>{selectServiceBookingEdit.service.price}</Typography>
            </Box>
          </Box>
          {selectServiceBookingUpdate && (
            <Box className="bg-gray-100 p-2 rounded-md mt-2 border-2 border-red-500">
              <Typography>Service after update</Typography>
              <Typography>{selectServiceBookingUpdate?.name}</Typography>
              <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                <Typography>
                  {moment(selectServiceBookingEdit?.from_time).format('hh:mm a')} *{' '}
                  {selectServiceBookingUpdate?.duration} minutes
                </Typography>
                <Typography>{selectServiceBookingUpdate?.price}</Typography>
              </Box>
            </Box>
          )}
          <Box className="mt-2 flex items-center gap-2">
            <Button
              className="w-full"
              variant="contained"
              onClick={() => {
                setChangeLayoutIndex(0);
                dispatch(resetDataEdit());
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectServiceBookingUpdate) {
                  // cập nhật lại listServiceBookingEdit
                  // tạo form_time, lấy duration của selectServiceBookingUpdate kết hợp với to_time từ selectServiceBookingEdit
                  const to_time = moment(selectServiceBookingEdit.from_time).add(selectServiceBookingUpdate.duration, 'minutes').format('YYYY-MM-DD HH:mm:ss');
                  const new_deposit_amount = selectServiceBookingUpdate.new_deposit_amount ? selectServiceBookingUpdate.new_deposit_amount : 0;
                  const newServiceBooking = {
                    to_time: to_time,
                    from_time: selectServiceBookingEdit.from_time,
                    status_request: selectServiceBookingEdit.status_request,
                    deposit_amount: Number(selectServiceBookingEdit.deposit_amount) + Number(new_deposit_amount),
                    service: {
                      id: selectServiceBookingUpdate.id,
                      name: selectServiceBookingUpdate.name,
                      price: selectServiceBookingUpdate.price,
                      duration: selectServiceBookingUpdate.duration,
                    },
                    service_id: selectServiceBookingUpdate.id,
                    therapist_id: selectServiceBookingEdit.therapist_id,
                    serviceName: selectServiceBookingUpdate.name,
                    discount_amount: selectServiceBookingEdit.discount_amount,
                    price: selectServiceBookingUpdate.price,
                    isEdit: true,
                    id: selectServiceBookingEdit.id,
                  };
                  const newListServiceBookingEdit = listServiceBookingEdit.map(item => {
                    if (item.id === selectServiceBookingEdit.id) {
                      return newServiceBooking;
                    }
                    return item;
                  });
                  dispatch(setListServiceBookingEdit(newListServiceBookingEdit));
                } else {
                  const new_deposit_amount = selectServiceBookingEdit.new_deposit_amount ? selectServiceBookingEdit.new_deposit_amount : 0;
                  const newServiceBooking = {
                    ...selectServiceBookingEdit,
                    deposit_amount: Number(selectServiceBookingEdit.deposit_amount) + Number(new_deposit_amount),
                  };
                  const newListServiceBookingEdit = listServiceBookingEdit.map(item => {
                    if (item.id === selectServiceBookingEdit.id) {
                      return newServiceBooking;
                    }
                    return item;
                  });
                  dispatch(setListServiceBookingEdit(newListServiceBookingEdit));
                }
                dispatch(resetDataEdit());
                setChangeLayoutIndex(0);
              }}
              className="w-full"
              variant="contained"
            >
              Save changes
            </Button>
          </Box>
        </Box>
      );
    case 2:
      return (
        <Box>
          <Box className="mt-2">
            <Typography fontWeight={600} fontSize={16}>
              Search service you want to change
            </Typography>
            <TextField
              sx={{
                width: '100%',
              }}
              value={searchService}
              onChange={e => setSearchService(e.target.value)}
            />
          </Box>
          {listServiceSelected.length > 0 && (
            <AccordionTherapistEdit listService={listServiceSelected} />
          )}
          {selectServiceBookingUpdate && (
            <Box mt={2}>
              <Button
                onClick={() => {
                  setChangeLayoutIndex(1);
                }}
                sx={{
                  width: '100%',
                }}
                variant="contained"
              >
                Done
              </Button>
            </Box>
          )}
        </Box>
      );
  }
};

export default EditService;
