import { useState, useCallback, useRef } from 'react';
import { WorkflowNode, WorkflowEdge } from '../types';

interface HistoryState {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export function useHistory(initialState: HistoryState) {
  const [history, setHistory] = useState<HistoryState[]>([initialState]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const isUndoingRef = useRef(false);

  const canUndo = currentIndex > 0;
  const canRedo = currentIndex < history.length - 1;

  const pushState = useCallback((nodes: WorkflowNode[], edges: WorkflowEdge[]) => {
    if (isUndoingRef.current) {
      isUndoingRef.current = false;
      return;
    }

    setHistory((prev) => {
      const newHistory = prev.slice(0, currentIndex + 1);
      newHistory.push({ nodes, edges });
      // Keep max 50 states
      if (newHistory.length > 50) {
        newHistory.shift();
        setCurrentIndex((i) => i - 1);
      }
      return newHistory;
    });
    setCurrentIndex((prev) => Math.min(prev + 1, 49));
  }, [currentIndex]);

  const undo = useCallback((): HistoryState | null => {
    if (!canUndo) return null;
    isUndoingRef.current = true;
    const newIndex = currentIndex - 1;
    setCurrentIndex(newIndex);
    return history[newIndex];
  }, [canUndo, currentIndex, history]);

  const redo = useCallback((): HistoryState | null => {
    if (!canRedo) return null;
    isUndoingRef.current = true;
    const newIndex = currentIndex + 1;
    setCurrentIndex(newIndex);
    return history[newIndex];
  }, [canRedo, currentIndex, history]);

  const resetHistory = useCallback((state: HistoryState) => {
    setHistory([state]);
    setCurrentIndex(0);
  }, []);

  return {
    canUndo,
    canRedo,
    pushState,
    undo,
    redo,
    resetHistory,
  };
}
