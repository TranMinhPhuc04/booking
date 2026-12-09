import { useEffect, useState } from 'react'

/**
 * Custom hook that debounces a value by a specified delay.
 *
 * @template T - The type of the value to debounce.
 * @param {T} value - The value to debounce (e.g., search input, API query).
 * @param {number} delay - The delay (in milliseconds) before the value is updated.
 * @returns {T} - The debounced value that will be updated after the specified delay.
 *
 * @example
 * const debouncedValue = useDebounce(searchTerm, 500);
 * useEffect(() => {
 *   if (debouncedValue) {
 *     // Perform search or API call
 *   }
 * }, [debouncedValue]);
 */
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

export default useDebounce
