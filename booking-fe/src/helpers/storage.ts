import { commonSettings } from '../utils/settings'

const loadFromLocalStorage = <T>(key: string, defaultValue: T): T => {
  return commonSettings.getStorageJson<T>(key) ?? defaultValue
}

const saveToLocalStorage = <T>(key: string, value: T) => commonSettings.setStorageJson<T>(key, value)

const removeFromLocalStorage = (key: string) => commonSettings.clearStorageItem(key)

export { loadFromLocalStorage, saveToLocalStorage, removeFromLocalStorage }
