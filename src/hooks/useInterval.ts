import { useEffect, useRef } from 'react';

type IntervalCallback = () => void;

type IntervalOptions = {
  immediate?: boolean;
};

export function useInterval(callback: IntervalCallback, delay: number | null, options: IntervalOptions = {}) {
  const savedCallback = useRef<IntervalCallback>();

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay === null) {
      return undefined;
    }

    if (options.immediate) {
      savedCallback.current?.();
    }

    const tick = () => savedCallback.current?.();
    const id = setInterval(tick, delay);

    return () => clearInterval(id);
  }, [delay, options.immediate]);
}
