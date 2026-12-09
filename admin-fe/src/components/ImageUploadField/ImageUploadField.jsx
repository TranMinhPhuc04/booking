import React, { useRef } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { Camera, Paperclip, Trash } from 'feather-icons-react';
import { useDispatch } from 'react-redux';
import { openImageModal, openCameraModal } from '../../store/reducers/media.reducer';
import cameraCallbackManager from '../../utils/cameraUtils';

const ImageUploadField = ({ label, files, onChange, cameraTitle = 'Chụp ảnh' }) => {
  const fileInputRef = useRef(null);
  const dispatch = useDispatch();

  // Lazy-load heic2any at runtime to avoid bundler/wasm initialization issues
  let heic2anyModule = null;
  const loadHeic2any = async () => {
    if (heic2anyModule) return heic2anyModule;
    const mod = await import('heic2any');
    heic2anyModule = mod.default || mod;
    return heic2anyModule;
  };

  const isHeicHeif = file => {
    const type = (file.type || '').toLowerCase();
    const name = (file.name || '').toLowerCase();
    return (
      type === 'image/heic' ||
      type === 'image/heif' ||
      name.endsWith('.heic') ||
      name.endsWith('.heif')
    );
  };

  const blobToDataURL = blob =>
    new Promise(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });

  const fileToDataURL = file =>
    new Promise(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });

  const loadImageFromBlob = blob =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(blob);
    });

  const maybeResize = async (
    blob,
    { maxDimension = 2000, mimeType = 'image/jpeg', quality = 0.82 } = {}
  ) => {
    try {
      const image = await loadImageFromBlob(blob);
      const { width, height } = image;
      const max = Math.max(width, height);
      if (max <= maxDimension) {
        return blob;
      }
      const scale = maxDimension / max;
      const targetWidth = Math.round(width * scale);
      const targetHeight = Math.round(height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
      const resizedBlob = await new Promise(resolve =>
        canvas.toBlob(b => resolve(b), mimeType, quality)
      );
      return resizedBlob || blob;
    } catch {
      return blob;
    }
  };

  const convertHeicToJpegBase64 = async originalFile => {
    try {
      const heic2any = await loadHeic2any();
      const convertedBlob = await heic2any({
        blob: originalFile,
        toType: 'image/jpeg',
        quality: 0.82,
      });
      const resizedBlob = await maybeResize(convertedBlob, {
        maxDimension: 2000,
        mimeType: 'image/jpeg',
        quality: 0.82,
      });
      const dataUrl = await blobToDataURL(resizedBlob);
      const jpgFile = new File(
        [resizedBlob],
        (originalFile.name || 'image').replace(/\.(heic|heif)$/i, '.jpg'),
        { type: 'image/jpeg' }
      );
      return { file: jpgFile, url: dataUrl };
    } catch (error) {
      console.error('Failed to convert HEIC/HEIF to JPEG base64:', error);
      // Fallback: return original as object URL so user can still proceed
      return { file: originalFile, url: URL.createObjectURL(originalFile) };
    }
  };

  const handleImageUpload = async event => {
    const fileList = Array.from(event.target.files || []);
    if (!fileList.length) return;
    const processed = await Promise.all(
      fileList.map(async file => {
        if (isHeicHeif(file)) {
          return await convertHeicToJpegBase64(file);
        }
        // Compress + convert to JPEG for UI and upload consistency
        const resizedBlob = await maybeResize(file, {
          maxDimension: 1600,
          mimeType: 'image/jpeg',
          quality: 0.82,
        });
        const dataUrl = await blobToDataURL(resizedBlob);
        const jpgFile = new File(
          [resizedBlob],
          (file.name || 'image').replace(/\.(png|jpg|jpeg|webp)$/i, '.jpg'),
          { type: 'image/jpeg' }
        );
        return { file: jpgFile, url: dataUrl };
      })
    );
    onChange([...(files || []), ...processed]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteImage = idx => {
    if (!files || idx < 0 || idx >= files.length) return;
    const removed = files[idx];
    if (removed?.url && removed.url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(removed.url);
      } catch { }
    }
    onChange(files.filter((_, i) => i !== idx));
  };

  const handleImageClick = idx => {
    dispatch(
      openImageModal({
        imageUrls: files.map(f => f.url),
        currentIndex: idx,
        title: label,
      })
    );
  };

  const handleOpenCamera = () => {
    const callbackId = cameraCallbackManager.registerCallback(async ({ file }) => {
      // Compress captured image and convert to base64 for UI
      const resizedBlob = await maybeResize(file, {
        maxDimension: 1600,
        mimeType: 'image/jpeg',
        quality: 0.82,
      });
      const dataUrl = await blobToDataURL(resizedBlob);
      const jpgFile = new File(
        [resizedBlob],
        (file.name || `photo_${Date.now()}`).replace(/\.(png|jpg|jpeg|webp)$/i, '.jpg'),
        { type: 'image/jpeg' }
      );
      onChange([...(files || []), { file: jpgFile, url: dataUrl }]);
    });
    dispatch(
      openCameraModal({
        callbackId: callbackId,
        title: cameraTitle,
      })
    );
  };

  return (
    <Box
      display="flex"
      alignItems="start"
      flexDirection="column"
      justifyContent="flex-start"
      gap={2}
      sx={{ mb: 2, mt: 2, width: '100%' }}
    >
      <Box
        display="flex"
        flex={1}
        width={'100%'}
        alignItems="center"
        justifyContent="space-between"
        gap="12px"
      >
        <Typography fontSize={16} fontWeight={600}>
          {label}
        </Typography>
        <Box display="flex" alignItems="center" gap="12px">
          <IconButton onClick={handleOpenCamera} color="error" title="Chụp ảnh">
            <Camera size={24} color="#F36F40" />
          </IconButton>
          <IconButton
            onClick={() => fileInputRef.current.click()}
            color="error"
            title="Chọn ảnh từ thư viện"
          >
            <Paperclip size={24} color="#F36F40" />
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*,image/heic,image/heif,.heic,.heif"
              style={{ display: 'none' }}
              multiple
            />
          </IconButton>
        </Box>
      </Box>
      {/* Preview ảnh */}
      <Box width={"100%"} display="flex" alignItems="center" gap={1} ml={2}>
        {files &&
          files.slice(0, 3).map((img, idx) => (
            <Box
              sx={{
                width: '100px',
                height: '80px',
              }}
              key={`${img.url}-${idx}-${img.file?.name || 'no-file'}`}
              position="relative"
              width={'max-content'}
            >
              <img
                src={img.url}
                alt={`upload-${idx}`}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  cursor: 'pointer',
                  borderRadius: '10px',
                }}
                onClick={() => handleImageClick(idx)}
              />
              <IconButton
                onClick={() => handleDeleteImage(idx)}
                style={{
                  position: 'absolute',
                  top: -10,
                  right: -10,
                  backgroundColor: 'black',
                  borderRadius: '50%',
                  width: '20px',
                  height: '20px',
                  padding: 5.5,
                }}
                aria-label="Xóa ảnh"
                tabIndex={0}
              >
                <Trash size={14} color="#fff" />
              </IconButton>
            </Box>
          ))}
        {files && files.length > 3 && (
          <Box
            sx={{
              width: '80px',
              height: '80px',
              borderRadius: '10px',
              border: '2px solid orange',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#f5f5f5',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: 20,
              position: 'relative',
            }}
            onClick={() => handleImageClick(3)}
            tabIndex={0}
            aria-label={`Xem thêm ${files.length - 3} ảnh`}
          >
            +{files.length - 3}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default ImageUploadField;
