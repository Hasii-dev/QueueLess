import { useCallback, useEffect, useState } from "react";

/**
 * useCountdown
 *
 * Counts down from `seconds` to 0 as soon as the component mounts.
 *
 *   const { remaining, isActive, restart } = useCountdown(60);
 *
 * The remaining time is derived from a fixed end time (not from counting
 * timer ticks), so it stays accurate even when the browser throttles timers
 * in a background tab.
 *
 * remaining: whole seconds left (0 when finished)
 * isActive:  true while the countdown is still running
 * restart:   starts again from `seconds` (call it from an event handler)
 */
function useCountdown(seconds) {
  const [remaining, setRemaining] = useState(seconds);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const endsAt = Date.now() + seconds * 1000;

    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) clearInterval(timer);
    }, 250);

    return () => clearInterval(timer);
  }, [runId, seconds]);

  const restart = useCallback(() => {
    setRemaining(seconds);
    setRunId((current) => current + 1);
  }, [seconds]);

  return { remaining, isActive: remaining > 0, restart };
}

export default useCountdown;
