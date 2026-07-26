export function createStore(initialState) {
  let state = Object.freeze({ ...initialState });
  const subscribers = new Set();

  return {
    getState() {
      return state;
    },

    setState(update) {
      const patch = typeof update === "function" ? update(state) : update;
      state = Object.freeze({ ...state, ...patch });
      subscribers.forEach((subscriber) => subscriber(state));
    },

    subscribe(subscriber) {
      subscribers.add(subscriber);
      return () => subscribers.delete(subscriber);
    }
  };
}
