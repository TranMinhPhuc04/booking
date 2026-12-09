import { Typography } from '@mui/material';
import { ChevronDown } from 'feather-icons-react';
import React, { useState } from 'react';
import AnimateHeight from 'react-animate-height';
import { Fancybox } from "@fancyapps/ui/dist/fancybox/";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import useFancybox from '../../../hooks/useFancyBox';

const DropdownConsentForm = ({ consentFormLinks }) => {
  const [height, setHeight] = useState("auto");
  const [fancyboxRef] = useFancybox({
    // Your custom options
  });

  return (
    <div>
      <div aria-expanded={height !== 0}
        aria-controls="example-panel"
        onClick={() => setHeight(height === 0 ? 'auto' : 0)} className='flex items-center justify-between'>
        <Typography variant="h4" fontSize={16} fontWeight={600} gutterBottom>
          List image consent form booking
        </Typography>
        <ChevronDown style={{
          transform: height === 0 ? 'rotate(0deg)' : 'rotate(180deg)',
        }} />
      </div>
      <AnimateHeight
        id="example-panel"
        duration={500}
        height={height} // see props documentation below
      >
        <div ref={fancyboxRef} className='grid grid-cols-3 gap-4'>
          {consentFormLinks?.map((item, index) => {
            return <a className='border border-black rounded-md h-32' data-fancybox="gallery" href={item} key={index}>
              <img className='w-full h-full rounded-md' src={item} alt="consent form" />
            </a>
          })}
        </div>
      </AnimateHeight>
    </div>
  );
}

export default DropdownConsentForm