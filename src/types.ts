import { Node, Edge } from '@xyflow/react';

// Serverless Workflow Specification Types
// Based on CNCF Serverless Workflow Specification v1.0.0

export interface WorkflowFunction {
  name: string;
  operation: string;
  type?: string;
  authRef?: string;
  metadata?: Record<string, unknown>;
}

export interface WorkflowEvent {
  name: string;
  type: string;
  source?: string;
  correlation?: EventCorrelation[];
  dataOnly?: boolean;
  metadata?: Record<string, unknown>;
}

export interface EventCorrelation {
  contextAttributeName: string;
  contextAttributeValue?: string;
}

export interface FunctionRef {
  refName: string;
  arguments?: Record<string, unknown>;
  selectionSet?: string;
  invoke?: 'sync' | 'async';
}

export interface EventRef {
  triggerEventRef: string;
  resultEventRef: string;
  resultEventTimeout?: string;
  data?: Record<string, unknown>;
}

export interface SubFlowRef {
  workflowId: string;
  version?: string;
  invoke?: 'sync' | 'async';
  onParentComplete?: 'terminate' | 'continue';
}

export interface Action {
  name?: string;
  functionRef?: string | FunctionRef;
  eventRef?: EventRef;
  subFlowRef?: SubFlowRef;
  sleep?: Sleep;
  retryRef?: string;
  nonRetryableErrors?: string[];
  retryableErrors?: string[];
  condition?: string;
  actionDataFilter?: ActionDataFilter;
  timeout?: string | Timeout;
  metadata?: Record<string, unknown>;
}

export interface ActionDataFilter {
  fromStateData?: string;
  toStateData?: string;
  results?: string;
  useResults?: boolean;
}

export interface Sleep {
  before?: string;
  after?: string;
}

export interface Transition {
  nextState: string;
  produceEvents?: ProducedEvent[];
  compensate?: boolean;
}

export interface ProducedEvent {
  eventRef: string;
  data?: string | Record<string, unknown>;
}

export interface End {
  produceEvents?: ProducedEvent[];
  compensate?: boolean;
  continueAs?: ContinueAs;
  terminate?: boolean;
}

export interface ContinueAs {
  workflowId?: string;
  version?: string;
  data?: string | Record<string, unknown>;
  workflowExecTimeout?: string | Timeout;
}

export interface Timeout {
  interval?: string;
  interrupt?: boolean;
}

export interface Error {
  errorRef?: string;
  errorRefs?: string[];
  transition?: string | Transition;
  end?: boolean | End;
}

export interface StateMetadata {
  position?: { x: number; y: number };
  width?: number;
  height?: number;
  color?: string;
  [key: string]: unknown;
}

// Union type for all state types
export type StateType =
  | 'operation'
  | 'event'
  | 'switch'
  | 'sleep'
  | 'parallel'
  | 'foreach'
  | 'callback'
  | 'inject'
  | 'signoff';

export interface BaseState {
  name: string;
  type: StateType;
  transition?: string | Transition;
  end?: boolean | End;
  metadata?: StateMetadata;
  timeouts?: StateTimeouts;
  stateDataFilter?: StateDataFilter;
  onErrors?: Error[];
}

export interface OperationState extends BaseState {
  type: 'operation';
  actions: Action[];
  usedForCompensation?: boolean;
  defaultCondition?: DefaultCondition;
}

export interface EventState extends BaseState {
  type: 'event';
  onEvents: OnEvent[];
  usedForCompensation?: boolean;
  defaultCondition?: DefaultCondition;
}

export interface OnEvent {
  eventRefs: string[];
  actionMode?: 'sequential' | 'parallel';
  actions?: Action[];
}

export interface SwitchState extends BaseState {
  type: 'switch';
  dataConditions?: DataCondition[];
  eventConditions?: EventCondition[];
  defaultCondition: DefaultCondition;
  usedForCompensation?: boolean;
}

export interface DataCondition {
  name?: string;
  condition: string;
  transition?: string | Transition;
  end?: boolean | End;
}

export interface EventCondition {
  name?: string;
  eventRef: string;
  transition?: string | Transition;
  end?: boolean | End;
}

export interface DefaultCondition {
  transition?: string | Transition;
  end?: boolean | End;
}

export interface SleepState extends BaseState {
  type: 'sleep';
  duration: string;
  usedForCompensation?: boolean;
}

export interface ParallelState extends BaseState {
  type: 'parallel';
  branches: Branch[];
  completionType?: 'and' | 'xor' | 'n_of_m';
  n?: number;
  branchTimeouts?: string | Timeout;
  usedForCompensation?: boolean;
}

export interface Branch {
  name: string;
  actions: Action[];
  timeouts?: BranchTimeouts;
}

export interface BranchTimeouts {
  actionExecTimeout?: string;
  branchExecTimeout?: string;
}

export interface ForEachState extends BaseState {
  type: 'foreach';
  inputCollection: string;
  outputCollection?: string;
  iterationParam: string;
  batchSize?: number;
  actions: Action[];
  mode?: 'sequential' | 'parallel';
  usedForCompensation?: boolean;
}

export interface CallbackState extends BaseState {
  type: 'callback';
  action: Action;
  eventRef: string;
  timeouts?: CallbackTimeouts;
  usedForCompensation?: boolean;
}

export interface CallbackTimeouts {
  actionExecTimeout?: string;
  eventTimeout?: string;
  stateExecTimeout?: string;
}

export interface InjectState extends BaseState {
  type: 'inject';
  data: Record<string, unknown>;
  usedForCompensation?: boolean;
}

export interface SignoffState extends BaseState {
  type: 'signoff';
  actions?: Action[];
}

export type WorkflowState =
  | OperationState
  | EventState
  | SwitchState
  | SleepState
  | ParallelState
  | ForEachState
  | CallbackState
  | InjectState
  | SignoffState
  | BaseState;

export interface StateTimeouts {
  stateExecTimeout?: string;
  actionExecTimeout?: string;
  branchExecTimeout?: string;
  eventTimeout?: string;
}

export interface StateDataFilter {
  input?: string;
  output?: string;
}

export interface WorkflowTimeouts {
  workflowExecTimeout?: string | Timeout;
  stateExecTimeout?: string | Timeout;
  actionExecTimeout?: string | Timeout;
  branchExecTimeout?: string | Timeout;
  eventTimeout?: string | Timeout;
  callbackEventTimeout?: string | Timeout;
}

export interface WorkflowError {
  name: string;
  code?: string;
  description?: string;
}

export interface Retry {
  name: string;
  delay?: string;
  maxDelay?: string;
  increment?: string;
  multiplier?: number;
  maxAttempts?: number | string;
  jitter?: number;
}

export interface WorkflowDSL {
  id: string;
  version: string;
  specVersion: string;
  name: string;
  description?: string;
  start: string;
  states: WorkflowState[];
  functions?: WorkflowFunction[];
  events?: WorkflowEvent[];
  retries?: Retry[];
  secrets?: string[];
  constants?: string | Record<string, unknown>;
  timeouts?: WorkflowTimeouts;
  errors?: WorkflowError[];
  autoRetries?: boolean;
  expressionLang?: string;
}

export interface WorkflowNodeData extends Record<string, unknown> {
  label: string;
  state: WorkflowState;
  isStart: boolean;
  isEnd: boolean;
}

export type WorkflowNode = Node<WorkflowNodeData>;
export type WorkflowEdge = Edge;
