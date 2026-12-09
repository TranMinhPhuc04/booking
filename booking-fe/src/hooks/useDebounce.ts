import { useEffect, useMemo, useCallback } from 'react'
import { debounce } from 'lodash'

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
const useDebounce = <T>(value: T, delay: number): T => {
  // Memoize the debounce function to avoid re-creating it on each render
  const debouncedValue = useMemo(() => {
    return debounce((newValue: T) => newValue, delay)
  }, [delay])

  // Create a callback for updating the debounced value
  const updateValue = useCallback(() => {
    return debouncedValue(value)
  }, [value, debouncedValue])

  useEffect(() => {
    // Set up a timeout to update the value after the delay
    const handler = setTimeout(() => {
      updateValue()
    }, delay)

    // Cleanup the timeout and cancel debouncing if the component unmounts or dependencies change
    return () => {
      clearTimeout(handler)
      debouncedValue.cancel()
    }
  }, [value, delay, debouncedValue, updateValue])

  // Return the debounced value
  return value
}

export default useDebounce
