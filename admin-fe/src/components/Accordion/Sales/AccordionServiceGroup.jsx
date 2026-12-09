import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
} from '@mui/material';
import { ChevronDown, Eye, Search, XCircle } from 'feather-icons-react';
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { TherapistServices } from '../../../services';
import AccordionTherapist from './AccordionTherapist';
import {
  setListServiceBooking,
  setListTherapistByServiceGroupId,
  setTherapistMapObject,
} from '../../../store/reducers/booking.reducer';
import moment from 'moment';
import { v4 as uuidv4 } from 'uuid';
import { get } from 'lodash';
import { useLocation } from '../../../context/LocationContext';
import { useTranslation } from 'react-i18next';

const AccordionServiceGroup = ({ dataServiceGroup, isLater, expand, setExpand }) => {
  const { t } = useTranslation('global');
  const dispatch = useDispatch();
  const { location } = useLocation();
  const [serviceSearch, setServiceSearch] = useState('');

  const { listServiceBooking, listTherapistByServiceGroupId, chooseDay, selectedTherapistRoster } =
    useSelector(state => state.BookingReducer);

  useEffect(() => {
    const savedExpand = localStorage.getItem('accordionServiceGroupExpand');
    if (savedExpand) {
      setExpand(savedExpand);
    }
  }, []);

  // Save expanded state to localStorage when it changes
  useEffect(() => {
    if (expand) {
      localStorage.setItem('accordionServiceGroupExpand', expand);
    } else {
      localStorage.removeItem('accordionServiceGroupExpand');
    }
  }, [expand]);

  // Handle service search
  const handleServiceSearchChange = e => {
    setServiceSearch(e.target.value);
  };

  const handleClearServiceSearch = () => {
    setServiceSearch('');
  };

  // Filter services in group
  const filterServicesInGroup = (therapists, searchTerm) => {
    if (!searchTerm.trim()) {
      return therapists;
    }

    return therapists
      .map(therapist => ({
        ...therapist,
        services:
          therapist.services?.filter(
            service =>
              service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
              service.description?.toLowerCase().includes(searchTerm.toLowerCase())
          ) || [],
      }))
      .filter(therapist => therapist.services.length > 0);
  };

  const handleGetTherapistByServiceGroupId = async () => {
    const res = await TherapistServices.getTherapistWithParams(
      location?.id,
      dataServiceGroup?.id,
      selectedTherapistRoster,
      chooseDay
    );
    const therapistsAvailable = res.filter(therapist => {
      console.log(therapist)
      return therapist.availability.some(
        avail =>
          avail.date === chooseDay &&
          Array.isArray(avail.hours) &&
          avail.hours.length > 0 &&
          avail.hours.some(hour => hour.status === 'on')
      );
    });

    const therapistMapObject = therapistsAvailable.reduce((acc, therapist) => {
      acc[therapist.id] = {
        first_name: therapist.first_name,
        last_name: therapist.last_name,
      };
      return acc;
    }, {});

    // Update map object with existing data
    dispatch(
      setTherapistMapObject({
        ...therapistMapObject,
        ...get(listTherapistByServiceGroupId, 'therapistMapObject', {}),
      })
    );

    // Update list therapist for current service group
    dispatch(
      setListTherapistByServiceGroupId({
        ...listTherapistByServiceGroupId,
        [dataServiceGroup.id]: therapistsAvailable,
      })
    );
  };

  // Reset listTherapistByServiceGroupId when location changes
  useEffect(() => {
    dispatch(setListTherapistByServiceGroupId({}));
  }, [location?.id]);

  useEffect(() => {
    // Check if we already have data for this service group
    if (get(listTherapistByServiceGroupId, dataServiceGroup.id)) {
      return;
    }

    if (expand === dataServiceGroup.id) {
      handleGetTherapistByServiceGroupId();
    }
  }, [expand, dataServiceGroup.id, listTherapistByServiceGroupId, location]);

  const handleAddNewServiceBooking = (
    therapistId,
    price,
    fromTime,
    toTime,
    statusRequest,
    service_name,
    service_id,
    deposit,
    is_complementary,
    service_group_id
  ) => {
    let newListServiceBooking = [...listServiceBooking];

    const getDate = moment(chooseDay).format('YYYY-MM-DD');

    const fromTimeFormat = `${getDate} ${moment(fromTime, 'HH:mm').format('HH:mm:ss')}`;
    const toTimeFormat = `${getDate} ${moment(toTime, 'HH:mm').format('HH:mm:ss')}`;
    const idServiceBooking = uuidv4();

    // Chỉ xóa booking cũ nếu có cùng ngày
    newListServiceBooking = newListServiceBooking.filter(item => {
      const itemDate = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('YYYY-MM-DD');
      return !(
        itemDate === getDate &&
        item.therapist_id === therapistId &&
        item.service_id === service_id
      );
    });
    newListServiceBooking.push({
      therapist_id: therapistId,
      service_id: service_id,
      price: price,
      from_time: fromTimeFormat,
      to_time: toTimeFormat,
      is_complementary: is_complementary,
      status_request: statusRequest,
      service_name: service_name,
      idServiceBooking: idServiceBooking,
      deposit: deposit,
      service_group_id,
    });

    dispatch(setListServiceBooking(newListServiceBooking));
  };

  // Apply filter to therapists
  const filteredTherapists = filterServicesInGroup(
    get(listTherapistByServiceGroupId, dataServiceGroup.id, []),
    serviceSearch
  );

  return (
    <Accordion
      expanded={expand === dataServiceGroup?.id}
      onChange={() => {
        const newExpanded = expand === dataServiceGroup?.id ? null : dataServiceGroup?.id;
        setExpand(newExpanded);

        // Reset search khi collapse
        if (!newExpanded) {
          setServiceSearch('');
        }

        if (!expand) {
          handleGetTherapistByServiceGroupId();
        }
      }}
      sx={{
        minHeight: '48px',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        '--Paper-shadow': 'none !important',
        '&::before': {
          content: 'none',
        },
        '& .MuiAccordion-root': {
          width: '100%',
          minHeight: '48px',
        },
        '& .MuiAccordionSummary-content': {
          margin: expand === dataServiceGroup?.id ? '0' : '12px 0',
        },
      }}
    >
      <AccordionSummary
        expandIcon={<ChevronDown />}
        aria-controls="panel1-content"
        id="panel1-header"
        sx={{
          borderRadius: expand === dataServiceGroup?.id ? '10px' : 0,
          backgroundColor:
            expand === dataServiceGroup?.id ? 'rgba(246, 139, 70, 0.20)' : 'transparent',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Eye color={'#F36F40'} size={24} />
          <Typography marginLeft={1} component="span">
            {dataServiceGroup.name}
          </Typography>
        </Box>
      </AccordionSummary>

      <AccordionDetails sx={{ padding: 0 }}>
        {/* Service Search Input */}
        <Box
          sx={{
            maxHeight: expand === dataServiceGroup?.id ? '80px' : '0px',
            overflow: 'hidden',
            transition: 'max-height 0.3s ease-in-out, opacity 0.3s ease-in-out',
            opacity: expand === dataServiceGroup?.id ? 1 : 0,
            transform: expand === dataServiceGroup?.id ? 'translateY(0)' : 'translateY(-10px)',
          }}
        >
          {expand === dataServiceGroup?.id && (
            <Box sx={{ p: 2, borderBottom: '1px solid #f0f0f0' }}>
              <TextField
                size="small"
                fullWidth
                value={serviceSearch}
                onChange={handleServiceSearchChange}
                placeholder={t('booking.addServiceContent.searchServicesPlaceholder')}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: 'rgba(246, 139, 70, 0.05)',
                    '&:hover': {
                      bgcolor: 'rgba(246, 139, 70, 0.08)',
                    },
                    '&.Mui-focused': {
                      bgcolor: 'rgba(246, 139, 70, 0.08)',
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#F36F40',
                      },
                    },
                  },
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search size={16} color="#F36F40" />
                      </InputAdornment>
                    ),
                    endAdornment: serviceSearch && (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          sx={{ padding: '4px' }}
                          onClick={handleClearServiceSearch}
                        >
                          <XCircle size={16} color="#666" />
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>
          )}
        </Box>

        <AccordionTherapist
          isLater={isLater}
          handleAddNewServiceBooking={handleAddNewServiceBooking}
          listTherapist={filteredTherapists}
          dataServiceGroup={dataServiceGroup}
        />
      </AccordionDetails>
    </Accordion>
  );
};

export default AccordionServiceGroup;
