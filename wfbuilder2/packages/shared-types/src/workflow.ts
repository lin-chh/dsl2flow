/**
 * Core workflow domain model
 * Shared between frontend and backend
 */

import type { DataType } from './node.js';

export interface WorkflowGraph {
  id: string;
  name: string;
  description?: string;
  version: string;
  nodes: DomainNode[];
  edges: DomainEdge[];
  startNodeId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface DomainNode {
  id: string;
  type: string;
  name: string;
  position: Position;
  config: NodeConfig;
  timeout?: number;
  retryPolicy?: RetryPolicy;
}

export interface DomainEdge {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  condition?: Expression;
}

export interface Position {
  x: number;
  y: number;
}

export interface NodeConfig {
  [key: string]: unknown;
}

export interface RetryPolicy {
  maxAttempts: number;
  delay: number;
  backoffMultiplier?: number;
}

export interface Expression {
  type: 'jsonata' | 'jq' | 'simple';
  value: string;
}

export interface VariableDefinition {
  name: string;
  type: DataType;
  required: boolean;
  defaultValue?: unknown;
}

/**
 * Create an empty workflow graph
 */
export function createEmptyWorkflow(id: string, name: string): WorkflowGraph {
  const now = new Date().toISOString();
  return {
    id,
    name,
    version: '1.0.0',
    nodes: [],
    edges: [],
    startNodeId: '',
    createdAt: now,
    updatedAt: now,
  };
}
