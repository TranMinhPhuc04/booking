import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  TextField,
  Avatar,
  Box,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  IconButton,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

const contacts = [
  {
    id: '1',
    name: '21 Industries',
    description: 'Lorem Ipsum',
    initials: '21',
    bgColor: '#2563eb',
  },
  {
    id: '2',
    name: 'Darcy Patterson',
    description: 'Lorem Ipsum',
    initials: 'DP',
    bgColor: '#fbcfe8',
  },
  {
    id: '3',
    name: 'Alex Hamilton',
    description: 'Lorem Ipsum',
    initials: 'AH',
    bgColor: '#d1d5db',
  },
  { id: '4', name: 'Bowen Group', description: 'Lorem Ipsum', initials: 'BG', bgColor: '#ef4444' },
  { id: '5', name: 'Taylor Smith', description: 'Lorem Ipsum', initials: 'TS', bgColor: '#9ca3af' },
];

const ContactsModal = ({ isOpen, onClose, onContactSelect }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleContactSelect = (contact) => {
    onContactSelect(contact);
    onClose();
  };

  return (
    <Dialog open={isOpen} onClose={onClose} sx={{ width: '400px' }}  fullWidth>
      <DialogContent sx={{ bgcolor: 'white', p: 3 }}>
        <DialogTitle sx={{ fontSize: '1.25rem', fontWeight: 600, p: 0, mb: 2 }}>
          Contacts
        </DialogTitle>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              bgcolor: 'grey.50',
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: 'grey.200',
                },
              },
            }}
          />

          <Box>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5 }}>
              All Contacts
            </Typography>
            <List
              sx={{
                maxHeight: 320,
                overflow: 'auto',
                '&::-webkit-scrollbar': {
                  width: '8px',
                },
                '&::-webkit-scrollbar-track': {
                  background: '#f1f1f1',
                  borderRadius: '4px',
                },
                '&::-webkit-scrollbar-thumb': {
                  background: '#888',
                  borderRadius: '4px',
                },
              }}
            >
              {filteredContacts.map((contact) => (
                <ListItem
                  key={contact.id}
                  onClick={() => handleContactSelect(contact)}
                  sx={{
                    cursor: 'pointer',
                    borderRadius: 1,
                    mb: 0.5,
                    '&:hover': {
                      bgcolor: 'orange.50',
                    },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: contact.bgColor }}>{contact.initials}</Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1" color="text.primary">
                        {contact.name}
                      </Typography>
                    }
                    secondary={
                      <Typography variant="body2" color="text.secondary">
                        {contact.description}
                      </Typography>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default ContactsModal;
