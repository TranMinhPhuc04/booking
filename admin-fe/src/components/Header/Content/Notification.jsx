import {
  Badge,
  Box,
  ClickAwayListener,
  IconButton,
  List,
  ListItemText,
  Paper,
  Popper,
  Tooltip,
  Typography,
} from '@mui/material';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import { useRef, useState } from 'react';
import Transitions from '../../@extended/Transitions';
import CustomCard from '../../MainCard/CustomCard';
import React from 'react';

export default function Notification({ isBottom }) {
  const [open, setOpen] = useState(false);
  const [notification, setNotification] = useState(4);
  const anchorRef = useRef(null);

  const handleToggle = () => {
    setOpen((prev) => !prev);
    if (!open) {
      setNotification(0);
    }
  };

  const handleClose = (event) => {
    if (anchorRef.current && anchorRef.current.contains(event.target)) {
      return;
    }
    setOpen(false);
  };

  return (
    <Box>
      <Tooltip title="Notification">
        <IconButton
          sx={{
            display: 'flex',
            width: '24px',
            height: '24px',
            aspectRatio: '1/1',
          }}
          ref={anchorRef}
          onClick={handleToggle}
        >
          <Badge
            badgeContent={notification}
            anchorOrigin={
              isBottom
                ? { vertical: 'bottom', horizontal: 'right' }
                : { vertical: 'top', horizontal: 'right' }
            }
            color="error"
            sx={{
              '& .MuiBadge-badge': !isBottom
                ? {
                  backgroundColor: '#ff4d4f',
                  top: '5px',
                  right: '5px',
                }
                : {
                  backgroundColor: 'black',
                  bottom: '5px',
                  right: '5px',
                },
            }}
          >
            <NotificationsNoneOutlinedIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popper
        placement={'bottom-start'}
        open={open}
        anchorEl={anchorRef.current}
        role={undefined}
        transition
        disablePortal
        modifiers={[
          {
            name: 'offset',
            options: {
              offset: [0, 9],
            },
          },
        ]}
      >
        {({ TransitionProps }) => (
          <ClickAwayListener onClickAway={handleClose}>
            <Transitions type="grow" position={'top-right'} in={open} {...TransitionProps}>
              <Paper>
                <CustomCard title="Notifications" onClose={handleClose}>
                  <List
                    component="nav"
                    sx={{
                      padding: '0 16px',
                      overflowY: 'auto',
                      display: 'flex',
                      maxHeight: 400,
                      overflowY: 'auto',
                      pr: 1,
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      boxSizing: 'content-box',
                      gap: '22px',
                    }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((item) => (
                      <ListItemText
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          alignSelf: 'stretch',
                        }}
                        primary={
                          <Typography
                            variant="h6"
                            component="div"
                            sx={{
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              textOverflow: 'ellipsis',
                              overflow: 'hidden',
                            }}
                          >
                            Notifications
                          </Typography>
                        }
                        secondary={
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              alignSelf: 'stretch',
                            }}
                          >
                            <Typography
                              component="span"
                              variant="body2"
                              sx={{ color: 'text.primary', display: 'inline' }}
                            >
                              Ali Connors
                            </Typography>

                            <Typography
                              component="div"
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                lineHeight: '18px',
                                height: '28px',
                                px: '12px',
                                gap: '5px',
                                borderRadius: '10px',
                                background: '#E5E5EA',
                                fontSize: 12,
                              }}
                            >
                              3 hours
                            </Typography>
                          </Box>
                        }
                      />
                    ))}
                  </List>
                </CustomCard>
              </Paper>
            </Transitions>
          </ClickAwayListener>
        )}
      </Popper>
    </Box>
  );
}
