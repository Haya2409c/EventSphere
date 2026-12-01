import { useEffect, useRef } from 'react';

// Calls fn every `ms` (default 15 s) while the page is open.
// Skips a tick when the browser tab is hidden. Always runs the newest fn
// ("latest ref" pattern), so the timer never sees old state.
const usePolling = (fn, ms = 15000) => {
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) fnRef.current();
    }, ms);
    return () => clearInterval(id);
  }, [ms]);
};

export default usePolling;
