import { renderHook, act } from '@testing-library/react';
import { useAwaitEndpointRollout } from './useAwaitEndpointRollout';

type Props = { endpointReleases?: Record<string, string> };

describe('useAwaitEndpointRollout', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  const setup = (initialProps: Props) => {
    const refetchEnvironments = jest.fn();
    const hook = renderHook(
      (props: Props) =>
        useAwaitEndpointRollout({
          endpointReleases: props.endpointReleases,
          refetchEnvironments,
        }),
      { initialProps },
    );
    return { ...hook, refetchEnvironments };
  };

  it('does not poll until a save begins the wait', () => {
    const { result, refetchEnvironments } = setup({
      endpointReleases: { 'tp-grpc-grpc': 'g1' },
    });
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(result.current.awaitingEndpointRollout).toBe(false);
    expect(refetchEnvironments).not.toHaveBeenCalled();
  });

  it('polls the environments until the first environment binds a new Endpoint release', () => {
    const { result, rerender, refetchEnvironments } = setup({
      endpointReleases: { 'tp-grpc-grpc': 'g1' },
    });

    act(() => result.current.beginAwaitingEndpointRollout());
    expect(result.current.awaitingEndpointRollout).toBe(true);
    act(() => {
      jest.advanceTimersByTime(4000);
    });
    expect(refetchEnvironments).toHaveBeenCalledTimes(2);

    // The controller binds the new release in the first environment.
    rerender({ endpointReleases: { 'tp-grpc-grpc': 'g2' } });
    expect(result.current.awaitingEndpointRollout).toBe(false);

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(refetchEnvironments).toHaveBeenCalledTimes(2);
  });

  it('stops when a new Endpoint is bound for the first time', () => {
    const { result, rerender } = setup({ endpointReleases: undefined });

    act(() => result.current.beginAwaitingEndpointRollout());
    rerender({ endpointReleases: { 'tp-grpc-grpc': 'g1' } });
    expect(result.current.awaitingEndpointRollout).toBe(false);
  });

  it('gives up after 30s when nothing changes', () => {
    const { result, refetchEnvironments } = setup({
      endpointReleases: { 'tp-grpc-grpc': 'g1' },
    });

    act(() => result.current.beginAwaitingEndpointRollout());
    act(() => {
      jest.advanceTimersByTime(30000);
    });
    expect(result.current.awaitingEndpointRollout).toBe(false);
    const calls = refetchEnvironments.mock.calls.length;
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(refetchEnvironments).toHaveBeenCalledTimes(calls);
  });
});
