import { Avatar } from '@mui/material';
import { get } from 'lodash';
import React from 'react';

const AvatarComponent = ({ roster }) => {
  const avatarUrl = (roster) => get(roster, 'avatar', '');
  const firstNameInitial = (roster) => get(roster, 'first_name', '').charAt(0);

  return avatarUrl(roster) ? (
    <Avatar
      sx={{
        width: 48,
        height: 48,
        backgroundColor: 'grey.300',
        fontWeight: 'bold',
      }}
      src={avatarUrl(roster)}
    />
  ) : (
    <Avatar
      sx={{
        width: 48,
        height: 48,
        backgroundColor: 'grey.300',
        fontWeight: 'bold',
      }}
    >
      {firstNameInitial(roster)}
    </Avatar>
  );
};

export default AvatarComponent;
