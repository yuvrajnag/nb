export interface UndoStack<T> {
  past: T[];
  present: T;
  future: T[];
  maxSize: number;
}

export function createUndoStack<T>(initial: T, maxSize = 60): UndoStack<T> {
  return {
    past: [],
    present: initial,
    future: [],
    maxSize,
  };
}

export function pushHistory<T>(stack: UndoStack<T>, next: T): UndoStack<T> {
  const nextPast = [...stack.past, stack.present];
  if (nextPast.length > stack.maxSize) {
    nextPast.splice(0, nextPast.length - stack.maxSize);
  }
  return {
    past: nextPast,
    present: next,
    future: [],
    maxSize: stack.maxSize,
  };
}

export function replacePresent<T>(stack: UndoStack<T>, next: T): UndoStack<T> {
  return {
    ...stack,
    present: next,
  };
}

export function canUndo<T>(stack: UndoStack<T>): boolean {
  return stack.past.length > 0;
}

export function canRedo<T>(stack: UndoStack<T>): boolean {
  return stack.future.length > 0;
}

export function undoHistory<T>(stack: UndoStack<T>): UndoStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future],
    maxSize: stack.maxSize,
  };
}

export function redoHistory<T>(stack: UndoStack<T>): UndoStack<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  return {
    past: [...stack.past, stack.present],
    present: next,
    future: stack.future.slice(1),
    maxSize: stack.maxSize,
  };
}
