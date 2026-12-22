import { useEffect, useState } from "react";

/** `value`, but only once it has stopped changing for `delay` ms. */
export function useDebounced<T extends string | number>(value: T, delay = 350): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
