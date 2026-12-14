/**
 * A promise the test settles by hand. Lets a test look at the state *while* a request is
 * still in flight (e.g. the optimistic message and the busy flag), then finish it.
 */
export const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};
