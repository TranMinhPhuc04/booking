// Utility để quản lý camera callbacks
class CameraCallbackManager {
  constructor() {
    this.callbacks = new Map();
    this.callbackId = 0;
  }

  // Đăng ký callback và trả về ID
  registerCallback(callback) {
    const id = `callback_${this.callbackId++}`;
    this.callbacks.set(id, callback);
    return id;
  }

  // Lấy callback theo ID
  getCallback(id) {
    return this.callbacks.get(id);
  }

  // Xóa callback
  removeCallback(id) {
    this.callbacks.delete(id);
  }

  // Thực thi callback
  executeCallback(id, data) {
    const callback = this.callbacks.get(id);
    if (callback) {
      callback(data);
      this.removeCallback(id); // Tự động xóa sau khi thực thi
    }
  }
}

// Singleton instance
const cameraCallbackManager = new CameraCallbackManager();

export default cameraCallbackManager;
