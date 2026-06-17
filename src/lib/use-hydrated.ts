import { useEffect, useState } from "react";

/** Returns true once mounted on the client — use to gate localStorage reads. */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
