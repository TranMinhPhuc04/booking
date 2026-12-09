import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isOpen: false,
  imageUrls: [], // mảng url ảnh
  currentIndex: 0, // index ảnh đang xem
  title: 'Image Preview',
  camera: {
    isOpen: false,
    capturedImage: null,
    isCapturing: false,
    callbackId: null,
  },
};

const mediaSlice = createSlice({
  name: 'media',

  initialState,

  reducers: {
    openImageModal: (state, action) => {
      state.isOpen = true;
      state.imageUrls = action.payload.imageUrls || [];
      state.currentIndex = action.payload.currentIndex || 0;
      state.title = action.payload.title || 'Image Preview';
    },

    closeImageModal: state => {
      state.isOpen = false;
      state.imageUrls = [];
      state.currentIndex = 0;
      state.title = 'Image Preview';
    },

    setImageModalIndex: (state, action) => {
      state.currentIndex = action.payload;
    },

    openCameraModal: (state, action) => {
      state.camera.isOpen = true;
      state.camera.callbackId = action.payload.callbackId;
      state.camera.title = action.payload.title || 'Chụp ảnh';
    },

    closeCameraModal: state => {
      state.camera.isOpen = false;
      state.camera.capturedImage = null;
      state.camera.callbackId = null;
    },

    setCapturedImage: (state, action) => {
      state.camera.capturedImage = action.payload;
    },

    setCapturing: (state, action) => {
      state.camera.isCapturing = action.payload;
    },
  },
});

export const {
  openImageModal,
  closeImageModal,
  setImageModalIndex,
  openCameraModal,
  closeCameraModal,
  setCapturedImage,
  setCapturing,
} = mediaSlice.actions;

export default mediaSlice.reducer;
