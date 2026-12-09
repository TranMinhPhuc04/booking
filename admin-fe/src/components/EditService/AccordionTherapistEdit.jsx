import {
  Avatar,
  Box,
  Card,
  CardContent,

  Stack,
  Typography,

} from '@mui/material';
import { get } from 'lodash';
import React from 'react';
import { useSelector } from 'react-redux';
import {
  normalTypographyStyle,
  secondTypographyStyle,
} from './../Modal/ModalAddInstantBooking/style';
import { useDispatch } from 'react-redux';
import { setSelectServiceBookingUpdate } from '../../store/reducers/editServiceBooking.reducer';
import Checkbox from '@mui/material/Checkbox';

const AccordionTherapistEdit = ({ listService }) => {
  const dispatch = useDispatch();
  const { selectServiceBookingUpdate } = useSelector(state => state.EditServiceBookingReducer);

  return (
    <Box sx={{ marginTop: '22px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {listService?.map(service => {
        return (
          <Card key={get(service, 'id', '')} variant="outlined" sx={{ border: 'none' }}>
            <CardContent
              sx={{
                padding: '0 !important',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  cursor: 'pointer',
                  px: 2,
                  py: 1,
                }}
                onClick={() => {
                  dispatch(setSelectServiceBookingUpdate(service));
                }}
              >
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Avatar
                    src={
                      get(service, 'avatar')
                        ? get(service, 'avatar')
                        : 'https://avatar.iran.liara.run/public/girl'
                    }
                    sx={{ width: 48, height: 48, background: 'rgba(246, 140, 70, 0.8)' }}
                  />

                  <Box>
                    <Typography sx={{ ...normalTypographyStyle, fontWeight: '500' }}>
                      {get(service, 'name', '')}
                    </Typography>

                    <Typography sx={{ ...secondTypographyStyle, color: '#8E8E93' }}>
                      {get(service, 'specialty', '')}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Box>
                    <Checkbox
                      checked={selectServiceBookingUpdate && selectServiceBookingUpdate?.id === service.id}
                      value={selectServiceBookingUpdate && selectServiceBookingUpdate?.id === service.id}
                    />
                  </Box>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );
};

export default AccordionTherapistEdit;
