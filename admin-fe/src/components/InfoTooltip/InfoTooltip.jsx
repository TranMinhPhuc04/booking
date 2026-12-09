import { useEffect, useState } from 'react';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

const placementMap = {
  top: 'top',
  bottom: 'bottom',
  left: 'left',
  right: 'right',
};

const InfoTooltip = ({
  label = 'Thông tin',
  content = '',
  position = 'top',
  id,
  className = '',
  enterTouchDelay = 0,
  leaveTouchDelay = 3000,
}) => {
  const [open, setOpen] = useState(false);

  const handleOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleToggle = () => {
    setOpen(prev => !prev);
  };

  const handleKeyDown = event => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false);
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setOpen(prev => !prev);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onWindowBlur = () => setOpen(false);
    window.addEventListener('blur', onWindowBlur);
    return () => window.removeEventListener('blur', onWindowBlur);
  }, [open]);

  const tooltipId = id || `info-tooltip-${Math.random().toString(36).slice(2, 8)}`;

  return (
    <div className={`inline-flex items-center ${className}`}>
      <ClickAwayListener onClickAway={handleClose}>
        <div>
          <Tooltip
            id={tooltipId}
            title={content}
            placement={placementMap[position] || 'top'}
            arrow
            disableInteractive={false}
            open={open}
            onOpen={handleOpen}
            onClose={handleClose}
            enterTouchDelay={enterTouchDelay}
            leaveTouchDelay={leaveTouchDelay}
          >
            <IconButton
              aria-label={label}
              aria-describedby={open ? tooltipId : undefined}
              aria-haspopup="dialog"
              size="small"
              onClick={handleToggle}
              onKeyDown={handleKeyDown}
              className="text-slate-500 hover:text-slate-700"
            >
              <InfoOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </div>
      </ClickAwayListener>
    </div>
  );
};

export default InfoTooltip;


