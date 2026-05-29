import { type SetStateAction, useEffect, useMemo, useState } from "react";
import { getAdaptor } from "skybridge/web";

export function useModelVisibleState<TState extends Record<string, unknown>>(
  defaultState: TState,
) {
  const adaptor = useMemo(() => getAdaptor(), []);
  const [state, setState] = useState(defaultState);

  useEffect(() => {
    adaptor.setViewState(state);
  }, [adaptor, state]);

  return [state, setState] as const satisfies readonly [
    TState,
    (state: SetStateAction<TState>) => void,
  ];
}
