# Workflow Builder Extension Guide

This guide demonstrates how to extend the workflow builder with new node types without modifying the core editor architecture.

## Overview

The workflow builder uses a **plugin-based architecture** where nodes are registered through the `NodeRegistry`. New nodes can be added by:

1. Creating a node definition file
2. Registering it in the built-in nodes index
3. The editor automatically discovers and renders it

## What Was Added (3 New Node Types)

### 1. Delay Node (`packages/shared-types/src/nodes/delay-node.ts`)

A node that pauses workflow execution for a specified duration.

**Features:**
- ISO 8601 duration format (e.g., `PT5M` for 5 minutes)
- Configurable timeout format
- Error handling port

**DSL Export:** Maps to Serverless Workflow `sleep` state type

```typescript
{
  name: 'Delay',
  type: 'sleep',
  duration: 'PT1M'
}
```

### 2. Event Wait Node (`packages/shared-types/src/nodes/event-wait-node.ts`)

A node that pauses execution until a specific external event is received.

**Features:**
- Event type filtering
- Event source filtering
- Correlation rules for event matching
- Timeout handling with optional continuation

**DSL Export:** Maps to Serverless Workflow `event` state type

```typescript
{
  name: 'Event Wait',
  type: 'event',
  onEvents: [{ eventRefs: ['order.completed'] }],
  timeouts: { eventTimeout: 'PT1H' }
}
```

### 3. Parallel Node (`packages/shared-types/src/nodes/parallel-node.ts`)

A node that executes multiple branches concurrently.

**Features:**
- Dynamic branch configuration (2-10 branches)
- Completion strategies: `allOf`, `anyOf`, `atLeast`
- Configurable timeout
- Cancel remaining branches option
- Dynamic output ports based on branches

**DSL Export:** Maps to Serverless Workflow `parallel` state type

```typescript
{
  name: 'Parallel',
  type: 'parallel',
  branches: [
    { name: 'Branch 1', actions: [] },
    { name: 'Branch 2', actions: [] }
  ],
  completionType: 'and'
}
```

## How It Works

### Architecture Flow

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Node Files    │────▶│  BuiltInNodes    │────▶│  NodeRegistry   │
│ (delay-node.ts) │     │    Registry      │     │   (runtime)     │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                                                              │
                                                              ▼
                                                       ┌─────────────────┐
                                                       │   Editor UI     │
                                                       │ (auto-discovers)│
                                                       └─────────────────┘
```

### Key Integration Points

1. **Node Definition** (`createNodeDefinition`)
   - Form schema for properties panel
   - Graph configuration (ports, styling)
   - Validation logic
   - DSL export mapping

2. **Registration** (`nodes/index.ts`)
   - Added to `BuiltInNodes` record
   - Type-safe registration via type field

3. **Auto-Discovery**
   - Editor queries registry for all nodes
   - No hardcoded node lists in editor

## File Changes

### New Files (Zero Core Modifications)

```
packages/shared-types/src/nodes/
├── delay-node.ts          # Delay node definition
├── event-wait-node.ts     # Event wait node definition
├── parallel-node.ts       # Parallel node definition

Modified Files (Registration Only):
packages/shared-types/src/nodes/index.ts   # Added exports and registration
```

### What Was NOT Changed

- No changes to `WorkflowCanvas.tsx`
- No changes to `NodePalette.tsx`
- No changes to `PropertiesPanel.tsx`
- No changes to validation engine
- No changes to export system

## Creating a New Node: Step-by-Step

### Step 1: Create Node Definition

```typescript
// src/nodes/my-custom-node.ts
import {
  createNodeDefinition,
  type NodeDefinition,
  type NodeValidationContext,
} from '../registry/node-definition.js';
import { createError, ValidationCodes } from '../registry/validation.js';
import type { ValidationIssue } from '../registry/validation.js';

export interface MyCustomNodeConfig {
  label: string;
  customField: string;
}

export function createMyCustomNodeDefinition(): NodeDefinition {
  return createNodeDefinition('myCustom', 'My Custom', 'control', {
    description: 'Does something custom',
    icon: 'Star',

    // Default data when node is created
    createDefaultData(): Record<string, unknown> {
      return {
        label: 'My Custom',
        customField: 'default value',
      };
    },

    // Form schema for properties panel
    editor: {
      formSchema: {
        type: 'object',
        properties: {
          label: { type: 'string', title: 'Label' },
          customField: { type: 'string', title: 'Custom Field' },
        },
        required: ['label'],
      },
      uiSchema: {
        'ui:order': ['label', 'customField'],
      },
    },

    // Graph/canvas configuration
    graph: {
      inputs: [
        { id: 'input', name: 'Input', dataType: 'any', required: true },
      ],
      outputs: [
        { id: 'output', name: 'Output', dataType: 'any' },
        { id: 'error', name: 'Error', dataType: 'error' },
      ],
      canStart: false,
      canEnd: false,
      style: {
        backgroundColor: '#e0e7ff',
        borderColor: '#6366f1',
        textColor: '#3730a3',
      },
    },

    // Validation logic
    validate(context: NodeValidationContext): ValidationIssue[] {
      const issues: ValidationIssue[] = [];
      const data = context.data as unknown as MyCustomNodeConfig;

      if (!data.label) {
        issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label required'));
      }

      return issues;
    },

    // DSL export mapping
    toDsl(context) {
      const data = context.data as unknown as MyCustomNodeConfig;
      return {
        name: data.label,
        type: 'operation',
        actions: [{ name: 'custom', functionRef: data.customField }],
      };
    },
  });
}

export const MyCustomNode = createMyCustomNodeDefinition();
```

### Step 2: Register in Index

```typescript
// src/nodes/index.ts

// 1. Export the new node
export { MyCustomNode, createMyCustomNodeDefinition, type MyCustomNodeConfig } from './my-custom-node.js';

// 2. Import it
import { MyCustomNode } from './my-custom-node.js';

// 3. Add to BuiltInNodes registry
export const BuiltInNodes: Record<string, NodeDefinition> = {
  [StartNode.type]: StartNode,
  [ActionNode.type]: ActionNode,
  // ... other nodes
  [MyCustomNode.type]: MyCustomNode,  // <-- Add here
};
```

### Step 3: Done!

The node automatically appears in:
- Node palette (categorized by `category` parameter)
- Canvas (drag and drop)
- Properties panel (form auto-generated from schema)
- Validation (runs your validation logic)
- DSL export (uses your `toDsl` function)

## Validation Features

Each new node includes validation:

```typescript
validate(context: NodeValidationContext): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const data = context.data as unknown as MyConfig;

  // Required field validation
  if (!data.label) {
    issues.push(createError(ValidationCodes.MISSING_REQUIRED_FIELD, 'Label is required'));
  }

  // Custom format validation
  if (!isValidPattern(data.duration)) {
    issues.push(createError(ValidationCodes.INVALID_FORMAT, 'Invalid format'));
  }

  // Warnings (non-blocking)
  if (data.branches?.length > 5) {
    issues.push(createWarning('PERF001', 'Many branches may impact performance'));
  }

  // Workflow context validation
  const hasOutput = context.workflow.links.some(l => l.sourceStepId === context.nodeId);
  if (!hasOutput) {
    issues.push(createWarning('CONN001', 'Node has no outgoing connections'));
  }

  return issues;
}
```

## DSL Export Mapping

Nodes define how they map to DSL:

```typescript
toDsl(context) {
  const data = context.data as unknown as MyConfig;

  // Access outgoing links for transitions
  const nextState = context.outgoingLinks[0]?.targetStepId;

  return {
    name: data.label,
    type: 'operation',  // or 'event', 'switch', 'sleep', etc.
    actions: [...],
    transition: nextState,
    end: !nextState,
  };
}
```

## Dynamic Ports

Nodes can have dynamic output ports:

```typescript
graph: {
  outputs: (props: NodePortProps) => {
    const config = props.config as unknown as MyConfig;

    // Generate ports based on configuration
    return config.branches.map(branch => ({
      id: branch.id,
      name: branch.label,
      dataType: 'any',
      required: false,
    }));
  },
}
```

## Testing New Nodes

```typescript
// Example: Testing the delay node
import { DelayNode } from './delay-node';

describe('DelayNode', () => {
  it('should create default data', () => {
    const data = DelayNode.editor.createDefaultData();
    expect(data.duration).toBe('PT1M');
    expect(data.durationFormat).toBe('iso8601');
  });

  it('should validate duration format', () => {
    const context = {
      nodeId: 'test',
      nodeType: 'delay',
      data: { label: 'Test', duration: 'invalid' },
      workflow: { steps: [], links: [] },
    };

    const issues = DelayNode.validate(context);
    expect(issues).toHaveLength(1);
    expect(issues[0].message).toContain('ISO 8601');
  });

  it('should export to DSL', () => {
    const context = {
      nodeId: 'test',
      nodeType: 'delay',
      nodeName: 'Wait',
      data: { label: 'Wait', duration: 'PT5M' },
      incomingLinks: [],
      outgoingLinks: [],
      format: 'serverless-workflow',
      generateChildDsl: () => null,
    };

    const dsl = DelayNode.toDsl(context);
    expect(dsl.type).toBe('sleep');
    expect(dsl.duration).toBe('PT5M');
  });
});
```

## Best Practices

1. **Use TypeScript interfaces** for config types - enables type safety
2. **Provide sensible defaults** - makes node easy to use
3. **Add validation** - catch errors early
4. **Use ISO standards** - for durations, dates (portability)
5. **Document with JSDoc** - helps other developers
6. **Export singleton** - `export const NodeName = createNodeDefinition()`
7. **Reuse validation codes** - use existing `ValidationCodes` or add new ones

## Summary

Adding new node types requires:

1. **One file**: Create node definition (100-200 lines)
2. **Three lines**: Export, import, and register in index
3. **Zero core changes**: Editor auto-discovers the node

The architecture ensures:
- ✅ No coupling to editor implementation
- ✅ Type-safe node definitions
- ✅ Consistent validation patterns
- ✅ Automatic UI generation
- ✅ Portable DSL export
