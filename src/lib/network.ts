import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from "expo-network";

/** Whether the phone can reach the internet. On iOS this only says it has a network. */
const reachable = (state: NetworkState) => state.isInternetReachable ?? state.isConnected;

/**
 * Runs `run` whenever the phone can reach the internet again after it could not, to refresh
 * what failed meanwhile. Only that: whether the gym's server answers is for a request to find
 * out, since a network promises nothing about it.
 */
export function onBackOnline(run: () => void): void {
  // Read once at the start too, so an app opened offline still notices the network coming back.
  let online: boolean | undefined;
  getNetworkStateAsync().then(
    (state) => (online ??= reachable(state)),
    () => {},
  );
  // Android reports every change to the network, often with nothing new: only a return counts.
  addNetworkStateListener((state) => {
    const now = reachable(state);
    if (now === undefined) return;
    if (now && online === false) run();
    online = now;
  });
}
