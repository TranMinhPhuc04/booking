import { commonSettings } from '../utils/settings'

const loadFromLocalStorage = (key = '', defaultValue = '') => commonSettings.getStorageJson(key) ?? defaultValue

const saveToLocalStorage = (key = '', value = '') => commonSettings.setStorageJson(key, value)

const removeFromLocalStorage = (key = '') => commonSettings.clearStorageItem(key)

export { loadFromLocalStorage, saveToLocalStorage, removeFromLocalStorage }
