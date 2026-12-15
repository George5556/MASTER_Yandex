import { useEffect, useState } from "react";

import { getPerformanceState, initPerformanceMode, isPerformanceLite, subscribePerformanceState } from "./mode";
import type { PerformanceState } from "./mode";

export function usePerformanceState(): PerformanceState {
  const [state, setState] = useState<PerformanceState>(() => getPerformanceState());

  useEffect(() => {
    initPerformanceMode();
    setState(getPerformanceState());
    return subscribePerformanceState(setState);
  }, []);

  return state;
}

export function usePerformanceLite(): boolean {
  const [lite, setLite] = useState<boolean>(() => isPerformanceLite());

  useEffect(() => {
    initPerformanceMode();

    const sync = () => setLite(isPerformanceLite());
    sync();

    return subscribePerformanceState((state) => setLite(state.lite));
  }, []);

  return lite;
}
