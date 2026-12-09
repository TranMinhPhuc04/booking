import AddIcon from '@mui/icons-material/Add';
import Profile from './Profile';
import LanguageIcon from '@mui/icons-material/Language';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import TextsmsIcon from '@mui/icons-material/Textsms';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationIcon from '@mui/icons-material/Notifications';
import { Box, IconButton, Menu, MenuItem, useTheme, Typography, Chip } from '@mui/material';
import React, { memo, useMemo, useState } from 'react';
import { useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';
import ButtonCustom from '../../Button/ButtonCustom';
import CheckIcon from '@mui/icons-material/Check';

const ActionMenu = memo(({ isTablet }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const [langAnchorEl, setLangAnchorEl] = useState(null);
  const isLangMenuOpen = Boolean(langAnchorEl);
  const { i18n } = useTranslation();

  const normalizedLang = (i18n.language || '').toLowerCase().startsWith('vi') ? 'vi' : 'en';
  const nextLang = normalizedLang === 'en' ? 'vi' : 'en';
  const languageLabel = useMemo(() => (normalizedLang === 'en' ? 'English' : 'Vietnamese'), [normalizedLang]);

  const languageOptions = [
    { code: 'en', label: 'English' },
    { code: 'vi', label: 'Vietnamese' },
  ];

  const handleOpen = e => setAnchorEl(e.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleOpenLangMenu = e => setLangAnchorEl(e.currentTarget);
  const handleCloseLangMenu = () => setLangAnchorEl(null);

  const handleChangeLanguage = code => {
    const target = code || 'en';
    i18n.changeLanguage(target);
    try {
      localStorage.setItem('i18nextLng', target);
    } catch (_) { }
    handleCloseLangMenu();
    handleClose();
  };

  return isTablet ? (
    <>
      <Profile />
    </>
  ) : (
    <>
      <Box>
        <ButtonCustom
          variant="outline"
          size="sm"
          onClick={handleOpenLangMenu}
          aria-label="open language select"
          leadingIcon={<LanguageIcon className='flex items-center w-5 h-5' />}
          trailingIcon={<KeyboardArrowDownIcon className='flex items-center w-5 h-5' />}
        >
          {languageLabel}
        </ButtonCustom>
        <Menu
          anchorEl={langAnchorEl}
          open={isLangMenuOpen}
          onClose={handleCloseLangMenu}
          sx={{
            '& .MuiPaper-root': { borderRadius: '8px' },
            '& .MuiList-padding': { padding: '4px 6px !important', minWidth: '140px' },
            '& .MuiTypography-root': {
              fontSize: '14px',
              fontWeight: 600,
              lineHeight: '20px',
              color: '#414651',
              textTransform: 'capitalize',
            },
            "& .MuiMenuItem-root": {
              padding: "6px 10px",
              borderRadius: "8px"
            },
            "& .Mui-selected": {
              backgroundColor: "unset"
            }
          }}
        >
          {languageOptions.map(opt => {
            const isActive = opt.code === normalizedLang;
            return (
              <MenuItem
                key={opt.code}
                selected={isActive}
                onClick={() => handleChangeLanguage(opt.code)}
                sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, px: 2 }}
              >
                <Typography>{opt.label}</Typography>
                {isActive ? <CheckIcon sx={{ color: '#EF6820', width: 18, height: 18 }} /> : null}
              </MenuItem>
            );
          })}
        </Menu>
      </Box>
      <Profile />
    </>
  );
});

const MenuHeader = memo(() => {
  const theme = useTheme();
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'));

  return (
    <Box display="flex" alignItems="center" gap={2}>
      <ActionMenu isTablet={isTablet} />
    </Box>
  );
});

export default MenuHeader;
