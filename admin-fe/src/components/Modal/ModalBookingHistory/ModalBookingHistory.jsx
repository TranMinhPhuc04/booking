import React, { useState, useEffect } from 'react';
import {
  Modal,
  Box,
  IconButton,
  Typography,
  List,
  ListItem,
  ListItemText,
  Divider,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import { Close as CloseIcon, ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { BookingServices } from '../../../services/Booking.services';
import { Services, TherapistServices } from '../../../services';
import BadgeStatusRequest from '../../Badge/BadgeStatusRequest';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '70%',
  maxWidth: 800,
  maxHeight: '90vh',
  bgcolor: 'background.paper',
  border: '1px solid #e0e0e0',
  borderRadius: 2,
  boxShadow: 24,
  p: 0,
  overflow: 'hidden',
  backgroundColor: 'white',
};

const ModalBookingHistory = ({ open, onClose, bookingId, bookingCode }) => {
  const [bookingDetail, setBookingDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState([]);
  const [therapists, setTherapists] = useState([]);

  useEffect(() => {
    if (open && bookingId) {
      fetchBookingDetail();
      fetchServicesAndTherapists();
    }
  }, [open, bookingId]);

  const fetchBookingDetail = async () => {
    setLoading(true);
    try {
      const response = await BookingServices.getBookingHistory(bookingId);
      setBookingDetail(response.data?.data || response);
    } catch (error) {
      console.error('Error fetching booking detail:', error);
      setBookingDetail(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchServicesAndTherapists = async () => {
    try {
      // Fetch services
      const servicesResponse = await Services.getAllServices();
      setServices(servicesResponse?.data || servicesResponse || []);

      // Fetch therapists
      const therapistsResponse = await TherapistServices.getListTherapist2();
      setTherapists(therapistsResponse?.data || therapistsResponse || []);


    } catch (error) {
      console.error('Error fetching services and therapists:', error);
      setServices([]);
      setTherapists([]);
    }
  };

  const formatDate = dateString => {
    return new Date(dateString).toLocaleString('vi-VN');
  };

  const parseNote = note => {
    try {
      const parsed = JSON.parse(note);
      let updatedBy = parsed.updated_by || 'N/A';

      // Map therapist ID to name
      if (updatedBy && typeof updatedBy === 'string') {
        const therapistIdMatch = updatedBy.match(/id:\s*([a-f0-9-]{36})/i);
        if (therapistIdMatch) {
          const therapistId = therapistIdMatch[1];
          const therapist = therapists.find(t => t.id === therapistId);
          if (therapist) {
            updatedBy = updatedBy.replace(/id:\s*[a-f0-9-]{36}/i, `name: ${therapist.name}`);
          }
        }

        const serviceIdMatch = updatedBy.match(/service id:\s*([a-f0-9-]{36})/i);
        if (serviceIdMatch) {
          const serviceId = serviceIdMatch[1];
          const service = services.find(s => s.id === serviceId);
          if (service) {
            updatedBy = updatedBy.replace(
              /service id:\s*[a-f0-9-]{36}/i,
              `service: ${service.name}`
            );
          }
        }
      }

      return {
        updatedBy,
        changes: parsed.changes || {},
        hasChanges: Object.keys(parsed.changes || {}).length > 0,
      };
    } catch {
      return {
        updatedBy: note || 'N/A',
        changes: {},
        hasChanges: false,
      };
    }
  };

  const handleClose = () => {
    setBookingDetail(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={style}>
        <div className="p-4 border-b border-gray-200 bg-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-800">Booking history details</h3>
            <IconButton onClick={handleClose}>
              <CloseIcon />
            </IconButton>
          </div>
        </div>

        <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <p className="text-sm text-gray-500">Loading booking details...</p>
            </div>
          ) : bookingDetail ? (
            <div>
              <List>
                {bookingDetail.status_history?.map((item, index) => (
                  <div key={item.id}>
                    <ListItem sx={{ px: 0 }}>
                      <ListItemText
                        primary={
                          <div>
                            <p className="text-sm font-medium">{item.booking_code}</p>
                            <p className="text-xs text-gray-500">{formatDate(item.created_at)}</p>
                          </div>
                        }
                        secondary={
                          <div className="mt-2">
                            <p className="text-sm text-gray-600 mb-2">
                              Updated by: {parseNote(item.note).updatedBy}
                            </p>
                          </div>
                        }
                      />
                    </ListItem>
                    {index < bookingDetail.status_history.length - 1 && <Divider />}
                  </div>
                ))}
              </List>
            </div>
          ) : (
            <p className="text-sm text-gray-500">No booking details found</p>
          )}
        </div>
      </Box>
    </Modal>
  );
};

export default ModalBookingHistory;
