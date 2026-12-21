// FI-003 Event bus + EventMap (story-003, ADR-0001 §4).
import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from '../../../src/foundation/events';
import type { EventBus } from '../../../src/foundation/events';

const TAPPED = { square: 'e4' } as const;
const SESSION = { sessionId: 's1' } as const;

function makeBus(maxDepth?: number): { bus: EventBus; log: ReturnType<typeof vi.fn> } {
  const log = vi.fn();
  return { bus: createEventBus({ log, maxDepth }), log };
}

/**
 * Registers a 'retry-requested' listener that re-emits from inside itself, so
 * the outermost emit is depth 1 and the last attempted emit is depth
 * `levels + 1`. Returns the listener-call counter.
 */
function chain(bus: EventBus, levels: number, onLevel?: (level: number) => void): { calls: number } {
  const counter = { calls: 0 };
  bus.on('retry-requested', (payload) => {
    counter.calls++;
    onLevel?.(counter.calls);
    if (counter.calls < levels + 1) bus.emit('retry-requested', payload);
  });
  return counter;
}

describe('event bus: delivery', () => {
  it('listeners of one event run in registration order', () => {
    // Arrange
    const { bus } = makeBus();
    const order: string[] = [];
    bus.on('square-tapped', () => order.push('a'));
    bus.on('square-tapped', () => order.push('b'));
    bus.on('square-tapped', () => order.push('c'));
    // Act
    bus.emit('square-tapped', TAPPED);
    // Assert
    expect(order).toEqual(['a', 'b', 'c']);
  });

  it('emit passes the payload and runs no listener of another event', () => {
    // Arrange
    const { bus } = makeBus();
    const onSquareTapped = vi.fn();
    const onDismissed = vi.fn();
    bus.on('square-tapped', onSquareTapped);
    bus.on('dismissed', onDismissed);
    // Act
    bus.emit('square-tapped', TAPPED);
    // Assert
    expect(onSquareTapped).toHaveBeenCalledExactlyOnceWith(TAPPED);
    expect(onDismissed).not.toHaveBeenCalled();
  });

  it('unsubscribe returned by on stops further delivery', () => {
    // Arrange
    const { bus } = makeBus();
    const onSquareTapped = vi.fn();
    const off = bus.on('square-tapped', onSquareTapped);
    // Act
    off();
    bus.emit('square-tapped', TAPPED);
    // Assert
    expect(onSquareTapped).not.toHaveBeenCalled();
  });

  it('listener added during an emit is not called by that emit', () => {
    // Arrange
    const { bus } = makeBus();
    const onLate = vi.fn();
    bus.on('square-tapped', () => {
      bus.on('square-tapped', onLate);
    });
    // Act
    bus.emit('square-tapped', TAPPED);
    // Assert
    expect(onLate).not.toHaveBeenCalled();
  });

  it('listener removed during an emit before it ran is skipped', () => {
    // Arrange
    const { bus } = makeBus();
    const onSecond = vi.fn();
    let offSecond = (): void => {};
    bus.on('square-tapped', () => offSecond());
    offSecond = bus.on('square-tapped', onSecond);
    // Act
    bus.emit('square-tapped', TAPPED);
    // Assert
    expect(onSecond).not.toHaveBeenCalled();
  });

  it('listener removed and re-added during an emit is not called by that emit', () => {
    // Arrange
    const { bus } = makeBus();
    const onSecond = vi.fn();
    let offSecond = (): void => {};
    bus.on('square-tapped', () => {
      offSecond();
      bus.on('square-tapped', onSecond);
    });
    offSecond = bus.on('square-tapped', onSecond);
    // Act
    bus.emit('square-tapped', TAPPED);
    // Assert
    expect(onSecond).not.toHaveBeenCalled();
  });

  it('same function registered twice for one event is called once', () => {
    // Arrange
    const { bus } = makeBus();
    const onSquareTapped = vi.fn();
    bus.on('square-tapped', onSquareTapped);
    bus.on('square-tapped', onSquareTapped);
    // Act
    bus.emit('square-tapped', TAPPED);
    // Assert
    expect(onSquareTapped).toHaveBeenCalledTimes(1);
  });
});

describe('event bus: nesting', () => {
  it('nested emit is delivered before the outer emit continues', () => {
    // Arrange
    const { bus } = makeBus();
    const order: string[] = [];
    bus.on('retry-requested', () => {
      order.push('outer-1:start');
      bus.emit('dismissed', SESSION);
      order.push('outer-1:end');
    });
    bus.on('retry-requested', () => order.push('outer-2'));
    bus.on('dismissed', () => order.push('nested'));
    // Act
    bus.emit('retry-requested', SESSION);
    // Assert
    expect(order).toEqual(['outer-1:start', 'nested', 'outer-1:end', 'outer-2']);
  });

  it('emit at depth exactly maxDepth is delivered and nothing is logged', () => {
    // Arrange
    const MAX_DEPTH = 4;
    const { bus, log } = makeBus(MAX_DEPTH);
    const counter = chain(bus, MAX_DEPTH - 1);
    // Act
    bus.emit('retry-requested', SESSION);
    // Assert
    expect(counter.calls).toBe(MAX_DEPTH);
    expect(log).not.toHaveBeenCalled();
  });

  it('emit at depth maxDepth plus one is logged and dropped', () => {
    // Arrange
    const MAX_DEPTH = 4;
    const { bus, log } = makeBus(MAX_DEPTH);
    const counter = chain(bus, MAX_DEPTH);
    // Act
    bus.emit('retry-requested', SESSION);
    // Assert
    expect(counter.calls).toBe(MAX_DEPTH);
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0]![0]).toContain('retry-requested');
  });

  it('default maxDepth is 16', () => {
    // Arrange
    const { bus, log } = makeBus();
    const counter = chain(bus, 16);
    // Act
    bus.emit('retry-requested', SESSION);
    // Assert
    expect(counter.calls).toBe(16);
    expect(log).toHaveBeenCalledOnce();
  });

  it('depth counter recovers after a nested listener throws', () => {
    // Arrange
    const MAX_DEPTH = 4;
    const { bus, log } = makeBus(MAX_DEPTH);
    let throwAtLevel = 2;
    const counter = chain(bus, MAX_DEPTH - 1, (level) => {
      if (level === throwAtLevel) throw new Error('boom');
    });
    bus.emit('retry-requested', SESSION);
    log.mockClear();
    counter.calls = 0;
    throwAtLevel = -1;
    // Act
    bus.emit('retry-requested', SESSION);
    // Assert
    expect(counter.calls).toBe(MAX_DEPTH);
    expect(log).not.toHaveBeenCalled();
  });
});

describe('event bus: errors', () => {
  it('throwing listener is logged with the event name and later listeners still run', () => {
    // Arrange
    const { bus, log } = makeBus();
    const error = new Error('boom');
    const onAfter = vi.fn();
    bus.on('cancelled', () => {
      throw error;
    });
    bus.on('cancelled', onAfter);
    // Act
    bus.emit('cancelled', SESSION);
    // Assert
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0]![0]).toContain('cancelled');
    expect(log.mock.calls[0]![1]).toBe(error);
    expect(onAfter).toHaveBeenCalledOnce();
  });

  it('listener returning a rejected thenable is logged with the event name', async () => {
    // Arrange
    const { bus, log } = makeBus();
    const error = new Error('rejected');
    bus.on('practice-complete', () => Promise.reject(error));
    // Act
    bus.emit('practice-complete', { lessonId: 'l1' });
    await Promise.resolve();
    // Assert
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0]![0]).toContain('practice-complete');
    expect(log.mock.calls[0]![1]).toBe(error);
  });

  it('throwing log never makes emit throw, for a listener throw or a dropped emit', () => {
    // Arrange
    const log = vi.fn(() => {
      throw new Error('log failed');
    });
    const bus = createEventBus({ log, maxDepth: 1 });
    bus.on('replay-opened', () => {
      throw new Error('listener failed');
    });
    bus.on('lesson-link-opened', () => bus.emit('lesson-link-opened', { gameId: 'g1' }));
    // Act
    const emitThrowing = (): void => bus.emit('replay-opened', { gameId: 'g1' });
    const emitTooDeep = (): void => bus.emit('lesson-link-opened', { gameId: 'g1' });
    // Assert
    expect(emitThrowing).not.toThrow();
    expect(emitTooDeep).not.toThrow();
    expect(log).toHaveBeenCalledTimes(2);
  });
});
