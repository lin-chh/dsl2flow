# Workflow Builder Web App - Design Document

**Version:** 1.0  
**Date:** 2026-04-04  
**Status:** Design Phase

---

## 1. High-Level Architecture

### 1.1 System Overview

```
+-------------------------------------------------------------+
|                        Frontend (React + TypeScript)         |
|  +----------------+  +------------------+  +--------------+ |
|  | Node Palette   |  | Workflow Canvas  |  | Properties   | |
|  | (Left Sidebar) |  | (Center)         |  | Panel (Right)| |
|  +----------------+  +------------------+  +--------------+ |
|                                                              |
|  +------------------+  +------------------+                  |
|  | DSL Export       |  | Debug Panel      |                  |
|  | (JSON/YAML)      |  | (Bottom)         |                  |
|  +------------------+  +------------------+                  |
+-------------------------------------------------------------+
                            |
                            | HTTP / WebSocket
                            v
+-------------------------------------------------------------+
|                     Backend (Spring Boot)                    |
|  +----------------+  +------------------+  +--------------+ |
|  | Workflow API   |  | Plugin Registry  |  | Validation   | |
|  | Controller     |  | Service          |  | Engine       | |
|  +----------------+  +------------------+  +--------------+ |
|                                                              |
|  +----------------+  +------------------+  +--------------+ |
|  | DSL Generator  |  | Workflow Store   |  | Node SDK     | |
|  | Service        |  | (Repository)     |  | (SPI)        | |
|  +----------------+  +------------------+  +--------------+ |
+-------------------------------------------------------------+
```

### 1.2 Key Architectural Principles

| Principle | Description |
|-----------|-------------|
| **Separation of Concerns** | UI graph model (React Flow) is strictly separate from DSL domain model |
| **Plugin Extensibility** | Nodes are plugins implementing a standard interface; core knows nothing about specific node types |
| **Validation Layers** | Structural validation (graph topology) separate from semantic validation (node config) |
| **DSL as Export** | The canonical model is the UI graph; DSL is a generated artifact, not the source of truth |
| **Type Safety** | Full TypeScript coverage on frontend; Java records + validation on backend |

---

## 2. Frontend Module Breakdown

### 2.1 Module Structure

```
src/
├── core/                          # Framework-agnostic domain logic
│   ├── models/                    # Domain entities (shared between UI and DSL)
│   │   ├── NodeDefinition.ts      # Metadata about node types
│   │   ├── WorkflowGraph.ts       # Graph structure (nodes, edges)
│   │   └── ValidationResult.ts    # Validation types
│   ├── ports/                     # Interfaces for plugin system
│   │   ├── NodePlugin.ts          # Interface for node implementations
│   │   ├── Validator.ts           # Interface for validation logic
│   │   └── DSLGenerator.ts        # Interface for DSL export
│   └── registry/                  # Plugin registry
│       └── NodeRegistry.ts        # Central registry for node types
│
├── ui/                            # React components
│   ├── canvas/
│   │   ├── WorkflowCanvas.tsx     # Main canvas (wraps React Flow)
│   │   ├── NodeWrapper.tsx        # Wrapper for custom nodes
│   │   ├── EdgeWrapper.tsx        # Custom edge components
│   │   └── hooks/
│   │       ├── useGraphState.ts   # Zustand store for graph
│   │       └── useCanvasActions.ts # Drag, drop, connect handlers
│   ├── palette/
│   │   ├── NodePalette.tsx        # Left sidebar with node types
│   │   ├── PaletteCategory.tsx    # Grouped node display
│   │   └── DraggableNodeItem.tsx  # Drag source for new nodes
│   ├── properties/
│   │   ├── PropertiesPanel.tsx    # Right sidebar (dynamic form)
│   │   ├── PropertyField.tsx      # Generic field renderer
│   │   └── fields/                # Specific field types
│   │       ├── StringField.tsx
│   │       ├── NumberField.tsx
│   │       ├── SelectField.tsx
│   │       └── CodeEditorField.tsx
│   └── debug/
│       ├── DebugPanel.tsx         # Bottom panel
│       ├── ValidationErrors.tsx
│       └── DSLPreview.tsx
│
├── adapters/                      # Concrete implementations
│   ├── dsl/
│   │   └── ServerlessWorkflowGenerator.ts  # Serverless Workflow export
│   ├── nodes/                     # Built-in node implementations
│   │   ├── start/
│   │   ├── task/
│   │   ├── condition/
│   │   ├── loop/
│   │   └── end/
│   └── validation/
│       └── GraphValidator.ts
│
└── infrastructure/
    ├── api/
    │   ├── WorkflowClient.ts      # HTTP client for backend
    │   └── PluginClient.ts
    └── state/
        └── WorkflowStore.ts       # Zustand global state
```

### 2.2 State Management Strategy

```typescript
// Zustand store structure
interface WorkflowStore {
  // Graph state (React Flow compatible)
  nodes: Node<UIData>[];
  edges: Edge[];
  
  // Selection state
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  
  // View state
  viewport: { x: number; y: number; zoom: number };
  
  // Actions
  addNode: (type: string, position: XYPosition) => void;
  updateNodeData: (id: string, data: Partial<UIData>) => void;
  removeNode: (id: string) => void;
  connectNodes: (source: string, target: string) => void;
  setSelectedNode: (id: string | null) => void;
  
  // Serialization
  toGraphModel: () => WorkflowGraph;
  fromGraphModel: (graph: WorkflowGraph) => void;
}
```

### 2.3 UI Data Model vs Domain Model

```typescript
// UI Model (what React Flow uses)
interface UIData {
  // Core properties every node has
  nodeTypeId: string;
  label: string;
  
  // Type-specific configuration (type-safe via generics)
  config: Record<string, unknown>;
  
  // Visual-only properties
  color?: string;
  icon?: string;
}

// Domain Model (what gets validated and exported)
interface WorkflowGraph {
  id: string;
  name: string;
  version: string;
  nodes: DomainNode[];
  edges: DomainEdge[];
  metadata: WorkflowMetadata;
}

interface DomainNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  config: NodeConfig;  // Validated by node type's schema
}
```

---

## 3. Domain Model Breakdown

### 3.1 Core Domain Entities

```typescript
// ==================== Node System ====================

interface NodeDefinition {
  id: string;                    // Unique type identifier
  category: NodeCategory;        // Grouping in palette
  version: string;
  
  // Display
  displayName: string;
  description: string;
  icon: string;
  color: string;
  
  // I/O Specification
  inputs: PortDefinition[];
  outputs: PortDefinition[];
  
  // Configuration
  configSchema: JSONSchema;      // JSON Schema for validation
  defaultConfig: NodeConfig;
  
  // Capabilities
  capabilities: NodeCapability[];
}

interface PortDefinition {
  id: string;
  name: string;
  type: DataType;
  required: boolean;
  multiple: boolean;             // Allow multiple connections?
}

enum NodeCategory {
  CONTROL_FLOW = 'control_flow',
  TASK = 'task',
  EVENT = 'event',
  DATA = 'data',
  CUSTOM = 'custom'
}

// ==================== Workflow Graph ====================

interface WorkflowGraph {
  id: string;
  name: string;
  description?: string;
  version: string;
  
  nodes: DomainNode[];
  edges: DomainEdge[];
  
  // Execution metadata
  startNodeId: string;
  globalVars: VariableDefinition[];
  
  // Audit
  createdAt: Date;
  updatedAt: Date;
}

interface DomainNode {
  id: string;
  type: string;                  // References NodeDefinition.id
  name: string;
  
  // Position (for UI restoration)
  position: { x: number; y: number };
  
  // Configuration (validated against NodeDefinition.configSchema)
  config: NodeConfig;
  
  // Execution metadata
  timeout?: number;
  retryPolicy?: RetryPolicy;
}

interface DomainEdge {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  
  // Conditional routing
  condition?: Expression;
}

// ==================== Validation ====================

interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

interface ValidationError {
  type: 'structural' | 'semantic' | 'config';
  target: { nodeId?: string; edgeId?: string };
  message: string;
  code: string;
}
```

### 3.2 Built-in Node Types

| Node Type | Category | Purpose | Key Config |
|-----------|----------|---------|------------|
| `start` | Control Flow | Entry point | Input parameters schema |
| `end` | Control Flow | Exit point | Output mapping |
| `task` | Task | Execute operation | Action type, parameters |
| `condition` | Control Flow | Branch logic | Condition expression |
| `switch` | Control Flow | Multi-branch | Cases with conditions |
| `foreach` | Control Flow | Iterate collection | Collection expression |
| `parallel` | Control Flow | Fork/join | Branch definitions |
| `sleep` | Task | Delay execution | Duration |
| `event` | Event | Emit/wait for event | Event type, payload |
| `subflow` | Task | Call nested workflow | Workflow ID, inputs |

---

## 4. Backend API Boundaries

### 4.1 API Layer Structure

```
com.workflowbuilder.backend
├── api                              # REST Controllers
│   ├── WorkflowController.java      # CRUD + validation endpoints
│   ├── NodeRegistryController.java  # Available node types
│   ├── PluginController.java        # Plugin lifecycle
│   └── DSLExportController.java     # Export endpoints
│
├── application                      # Application Services
│   ├── WorkflowService.java         # Orchestration logic
│   ├── ValidationService.java       # Validation orchestration
│   ├── PluginService.java           # Plugin management
│   └── DSLGenerationService.java    # DSL export orchestration
│
├── domain                           # Domain Layer (pure Java)
│   ├── model                        # Domain entities
│   ├── repository                   # Repository interfaces
│   ├── service                      # Domain services
│   └── validation                   # Validation rules
│
├── infrastructure                   # Technical concerns
│   ├── persistence                  # JPA implementations
│   ├── plugin                       # Plugin loading mechanism
│   ├── dsl                          # DSL generators
│   └── web                          # DTOs, mappers, exceptions
```

### 4.2 REST API Endpoints

```yaml
# Workflows
GET    /api/v1/workflows              # List workflows
POST   /api/v1/workflows              # Create workflow
GET    /api/v1/workflows/{id}         # Get workflow
PUT    /api/v1/workflows/{id}         # Update workflow
DELETE /api/v1/workflows/{id}         # Delete workflow

POST   /api/v1/workflows/{id}/validate   # Validate workflow
POST   /api/v1/workflows/{id}/clone      # Duplicate workflow

# Node Registry
GET    /api/v1/nodes                  # List all node types
GET    /api/v1/nodes/{typeId}         # Get node definition
GET    /api/v1/nodes/categories       # Get categories

# DSL Export
POST   /api/v1/workflows/{id}/export/serverless   # Export to Serverless Workflow
POST   /api/v1/workflows/{id}/export/camunda      # Export to BPMN (future)
GET    /api/v1/export/formats         # List supported formats

# Plugins (admin only)
GET    /api/v1/plugins                # List installed plugins
POST   /api/v1/plugins                # Install/Upload plugin
DELETE /api/v1/plugins/{id}           # Uninstall plugin
POST   /api/v1/plugins/{id}/reload    # Reload plugin
```

### 4.3 Key Request/Response DTOs

```java
// Workflow Graph DTO (frontend <-> backend)
public record WorkflowGraphDTO(
    String id,
    String name,
    String description,
    String version,
    List<NodeDTO> nodes,
    List<EdgeDTO> edges,
    String startNodeId,
    Map<String, Object> metadata
) {}

public record NodeDTO(
    String id,
    String type,
    String name,
    PositionDTO position,
    JsonNode config,
    Integer timeout,
    RetryPolicyDTO retryPolicy
) {}

// Validation Response
public record ValidationResponse(
    boolean valid,
    List<ValidationErrorDTO> errors,
    List<ValidationWarningDTO> warnings
) {}

// DSL Export
public record DSLExportRequest(
    String format,           // "serverless-workflow"
    String version,          // DSL spec version
    Map<String, Object> options
) {}

public record DSLExportResponse(
    String format,
    String content,          // YAML or JSON
    List<ExportWarning> warnings
) {}
```

### 4.4 Domain Service Interfaces

```java
// Core domain service for workflow operations
public interface WorkflowDomainService {
    WorkflowGraph createWorkflow(CreateWorkflowCommand cmd);
    WorkflowGraph updateWorkflow(UpdateWorkflowCommand cmd);
    ValidationResult validate(WorkflowGraph workflow);
}

// Plugin SDK SPI (Service Provider Interface)
public interface NodePlugin {
    NodeDefinition getDefinition();
    ValidationResult validateConfig(JsonNode config);
    Optional<DSLOutput> generateDSL(NodeInstance node, DSLContext ctx);
}

// DSL Generator SPI
public interface DSLGenerator {
    String getFormat();
    String getVersion();
    boolean supports(NodeDefinition nodeType);
    String generate(WorkflowGraph workflow, DSLGenerationOptions options);
}
```

---

## 5. Plugin/Node Registry Design

### 5.1 Plugin Architecture

```
+-----------------------------------------------------+
|                 Core Application                     |
|  +-----------------------------------------------+  |
|  |           NodeRegistry (Singleton)            |  |
|  |  - Map<String, NodeDefinition> definitions    |  |
|  |  - Map<String, NodePlugin> plugins            |  |
|  |  - Map<String, DSLGenerator> dslGenerators    |  |
|  +-----------------------------------------------+  |
+-----------------------------------------------------+
                          |
          +---------------+---------------+
          |                               |
+---------v----------+        +-----------v-----------+
|  Built-in Nodes    |        |   External Plugins    |
|  (JAR classpath)   |        |   (Dynamic loading)   |
+--------------------+        +-----------------------+
```

### 5.2 Plugin Manifest Schema

```yaml
# plugin-manifest.yaml
apiVersion: v1
name: custom-task-nodes
version: 1.2.0
description: Custom task implementations
author: ACME Corp
license: Apache-2.0

nodes:
  - type: acme.http-request
    category: task
    displayName: HTTP Request
    description: Make HTTP API calls
    icon: https://.../http-icon.svg
    configSchema: schemas/http-request.json
    
  - type: acme.database-query
    category: task
    displayName: Database Query
    description: Execute SQL queries
    icon: https://.../db-icon.svg
    configSchema: schemas/db-query.json

dependencies:
  - name: workflow-builder-core
    version: ">=1.0.0"
```

### 5.3 Frontend Plugin Registration

```typescript
// Node plugin interface (frontend)
interface UINodePlugin {
  // Metadata
  definition: NodeDefinition;
  
  // Component for rendering node on canvas
  canvasComponent: ComponentType<NodeCanvasProps>;
  
  // Form component for properties panel
  configFormComponent: ComponentType<ConfigFormProps>;
  
  // Validation logic (client-side)
  validateConfig?: (config: NodeConfig) => ValidationError[];
  
  // DSL generation contribution
  generateDSL?: (node: DomainNode, ctx: DSLContext) => DSLOutput;
}

// Registration
class NodeRegistry {
  private plugins = new Map<string, UINodePlugin>();
  
  register(plugin: UINodePlugin): void {
    this.plugins.set(plugin.definition.id, plugin);
  }
  
  get(type: string): UINodePlugin | undefined {
    return this.plugins.get(type);
  }
  
  getByCategory(category: NodeCategory): UINodePlugin[] {
    return Array.from(this.plugins.values())
      .filter(p => p.definition.category === category);
  }
}
```

### 5.4 Backend Plugin Loading (Spring)

```java
@Configuration
public class PluginConfiguration {
    
    @Bean
    public NodePluginRegistry nodePluginRegistry() {
        return new NodePluginRegistry();
    }
    
    // Built-in plugins are auto-discovered via @Component
    @Bean
    public NodePlugin startNodePlugin() {
        return new StartNodePlugin();
    }
    
    @Bean
    public NodePlugin taskNodePlugin() {
        return new TaskNodePlugin();
    }
    
    // External plugins loaded from plugin directory
    @EventListener(ApplicationReadyEvent.class)
    public void loadExternalPlugins() {
        Path pluginDir = Paths.get("plugins");
        // Load JARs, validate manifests, register plugins
    }
}
```

---

## 6. Validation Architecture

### 6.1 Validation Layers

```
┌─────────────────────────────────────────────────────────────┐
│  LAYER 3: SEMANTIC VALIDATION                               │
│  - Node-specific business rules                             │
│  - Expression syntax checking                               │
│  - Variable reference resolution                            │
│  - Plugin-provided validators                               │
└─────────────────────────────────────────────────────────────┘
                            ▲
┌─────────────────────────────────────────────────────────────┐
│  LAYER 2: CONFIG VALIDATION                                 │
│  - JSON Schema validation per node type                     │
│  - Required fields, types, constraints                      │
│  - Default value application                                │
└─────────────────────────────────────────────────────────────┘
                            ▲
┌─────────────────────────────────────────────────────────────┐
│  LAYER 1: STRUCTURAL VALIDATION                             │
│  - Graph connectivity (no orphaned nodes)                   │
│  - Single start node                                        │
│  - No cycles (unless explicitly allowed)                    │
│  - Port compatibility (input/output counts)                 │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 Validation Rule Engine

```java
// Validation rule interface
public interface ValidationRule {
    ValidationError apply(WorkflowGraph workflow, ValidationContext ctx);
}

// Structural rules
public class SingleStartNodeRule implements ValidationRule {
    @Override
    public ValidationError apply(WorkflowGraph w, ValidationContext ctx) {
        long startCount = w.nodes().stream()
            .filter(n -> n.type().equals("start"))
            .count();
        if (startCount != 1) {
            return new ValidationError(
                "STRUCTURAL",
                null,
                "Workflow must have exactly one start node",
                "E001"
            );
        }
        return null;
    }
}

public class NoOrphanedNodesRule implements ValidationRule {
    @Override
    public ValidationError apply(WorkflowGraph w, ValidationContext ctx) {
        Set<String> connectedNodes = w.edges().stream()
            .flatMap(e -> Stream.of(e.sourceNodeId(), e.targetNodeId()))
            .collect(Collectors.toSet());
        
        List<DomainNode> orphaned = w.nodes().stream()
            .filter(n -> !connectedNodes.contains(n.id()) 
                      && !n.type().equals("start"))
            .toList();
        
        if (!orphaned.isEmpty()) {
            return new ValidationError(
                "STRUCTURAL",
                orphaned.get(0).id(),
                "Node is not connected to the workflow",
                "E002"
            );
        }
        return null;
    }
}

// Config validation using JSON Schema
public class SchemaValidationRule implements ValidationRule {
    private final JsonSchemaFactory schemaFactory;
    private final NodeRegistry nodeRegistry;
    
    @Override
    public ValidationError apply(WorkflowGraph w, ValidationContext ctx) {
        for (DomainNode node : w.nodes()) {
            NodeDefinition def = nodeRegistry.get(node.type());
            JsonSchema schema = schemaFactory.getSchema(def.configSchema());
            
            Set<ValidationMessage> errors = schema.validate(node.config());
            if (!errors.isEmpty()) {
                return new ValidationError(
                    "CONFIG",
                    node.id(),
                    errors.iterator().next().getMessage(),
                    "E100"
                );
            }
        }
        return null;
    }
}
```

### 6.3 Frontend Validation Integration

```typescript
// Real-time validation in UI
interface ValidationOrchestrator {
  // Validate on every change (debounced)
  validateLive(graph: WorkflowGraph): ValidationResult;
  
  // Full validation before save/export
  validateStrict(graph: WorkflowGraph): ValidationResult;
}

// Zustand store integration
useWorkflowStore.subscribe((state) => {
  // Debounce validation
  debouncedValidate(state.toGraphModel());
});

// Visual indicators in canvas
interface NodeCanvasProps {
  data: UIData;
  isValid: boolean;
  validationErrors: ValidationError[];
}
```

---

## 7. DSL Export Architecture

### 7.1 Export Pipeline

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  WorkflowGraph  │───▶│  Transformer     │───▶│  DSL Document   │
│  (Domain Model) │    │  (Graph → DSL)   │    │  (Serverless    │
└─────────────────┘    └──────────────────┘    │   Workflow)     │
                                                └─────────────────┘
                                                          │
                    ┌──────────────────────────────────────┼──────┐
                    ▼                                      ▼      ▼
              ┌──────────┐                          ┌────────┐ ┌───────┐
              │  YAML    │                          │  JSON  │ │  BPMN │
              │  Output  │                          │ Output │ │(future│
              └──────────┘                          └────────┘ └───────┘
```

### 7.2 Serverless Workflow Mapping

```java
@Component
public class ServerlessWorkflowGenerator implements DSLGenerator {
    
    private static final String SPEC_VERSION = "1.0.0";
    
    @Override
    public String getFormat() {
        return "serverless-workflow";
    }
    
    @Override
    public String getVersion() {
        return SPEC_VERSION;
    }
    
    @Override
    public String generate(WorkflowGraph workflow, DSLGenerationOptions opts) {
        ServerlessWorkflow sw = new ServerlessWorkflow();
        
        // Map metadata
        sw.setId(workflow.id());
        sw.setName(workflow.name());
        sw.setVersion(workflow.version());
        
        // Transform nodes to states
        Map<String, State> states = new LinkedHashMap<>();
        for (DomainNode node : workflow.nodes()) {
            State state = transformNode(node, workflow);
            states.put(node.id(), state);
        }
        
        // Build transitions from edges
        for (DomainEdge edge : workflow.edges()) {
            addTransition(states, edge);
        }
        
        sw.setStates(new ArrayList<>(states.values()));
        
        // Serialize to YAML
        return yamlMapper.writeValueAsString(sw);
    }
    
    private State transformNode(DomainNode node, WorkflowGraph ctx) {
        return switch (node.type()) {
            case "start" -> new OperationState(/* ... */);
            case "task" -> transformTaskNode(node);
            case "condition" -> transformConditionNode(node);
            case "foreach" -> transformForeachNode(node);
            case "end" -> new EndState(/* ... */);
            default -> pluginTransform(node, ctx);
        };
    }
    
    private State pluginTransform(DomainNode node, WorkflowGraph ctx) {
        NodePlugin plugin = pluginRegistry.get(node.type());
        return plugin.generateDSL(node, new DSLContext(ctx))
            .orElseThrow(() -> new UnsupportedNodeException(node.type()));
    }
}
```

### 7.3 Node-to-DSL Transformation Examples

| UI Node | Serverless Workflow State |
|---------|---------------------------|
| `start` | Initial `operation` state or `start` definition |
| `task` | `operation` state with action definition |
| `condition` | `switch` state with dataConditions |
| `foreach` | `foreach` state with iteration parameters |
| `parallel` | `parallel` state with branch definitions |
| `sleep` | `sleep` state with duration |
| `event` | `event` state with onEvents definition |
| `subflow` | `subflow` state referencing another workflow |

### 7.4 Extension Points for New DSL Formats

```java
// To support a new DSL format (e.g., BPMN):

@Component
public class BPMNGenerator implements DSLGenerator {
    @Override
    public String getFormat() {
        return "bpmn";
    }
    
    @Override
    public String generate(WorkflowGraph workflow, DSLGenerationOptions opts) {
        // Transform to BPMN XML
    }
}

// Registration is automatic via Spring @Component
// Frontend discovers available formats via GET /api/v1/export/formats
```

---

## 8. Phased Implementation Plan

### Phase 1: Foundation (Weeks 1-3)
**Goal:** Working canvas with basic nodes

| Task | Deliverable |
|------|-------------|
| Setup React project with React Flow | Project scaffold |
| Setup Spring Boot backend | API server running |
| Implement core domain models | TypeScript/Java models |
| Build NodeRegistry (frontend) | Static node registration |
| Implement basic canvas (add/move/connect) | Interactive workflow graph |
| Implement Node Palette | Left sidebar with drag-to-add |
| Implement Properties Panel | Right panel with basic form |
| **Milestone:** | Create and edit a simple linear workflow |

### Phase 2: Core Features (Weeks 4-6)
**Goal:** Full workflow editing with validation

| Task | Deliverable |
|------|-------------|
| Implement structural validation | Validation engine with graph rules |
| Implement config validation (JSON Schema) | Schema-based field validation |
| Add built-in node types | start, end, task, condition |
| Implement real-time validation | Visual error indicators |
| Add edge routing and styling | Proper connection lines |
| Implement undo/redo | History management |
| Persist workflows to backend | CRUD operations |
| **Milestone:** | Create, validate, and save a branching workflow |

### Phase 3: DSL Export (Weeks 7-8)
**Goal:** Export to Serverless Workflow specification

| Task | Deliverable |
|------|-------------|
| Implement ServerlessWorkflowGenerator | YAML export |
| Map built-in nodes to DSL states | Transformation rules |
| Add export UI with preview | DSL preview panel |
| Implement validation pre-export | Export-time checks |
| Add version compatibility checks | Spec version handling |
| **Milestone:** | Export a valid Serverless Workflow YAML |

### Phase 4: Plugin System (Weeks 9-10)
**Goal:** Extensible node types

| Task | Deliverable |
|------|-------------|
| Define plugin manifest schema | YAML schema |
| Implement backend plugin loader | Dynamic JAR loading |
| Implement frontend plugin registration | Runtime node type registration |
| Create plugin SDK artifacts | `@workflow-builder/plugin-sdk` |
| Build sample plugin | HTTP Request node plugin |
| Add plugin management API | Install/reload/uninstall endpoints |
| **Milestone:** | Load and use a custom plugin node |

### Phase 5: Polish & Advanced Features (Weeks 11-12)
**Goal:** Production-ready experience

| Task | Deliverable |
|------|-------------|
| Add debug/execution preview | Bottom panel with simulation |
| Implement search and filter | Find nodes, palette filtering |
| Add copy/paste and multi-select | Standard editing operations |
| Implement workflow templates | New workflow from template |
| Add keyboard shortcuts | Accessibility improvements |
| Performance optimization | Large workflow handling |
| **Milestone:** | Release-ready workflow builder |

---

## 9. Technology Stack Summary

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend Framework | React 18+ | UI components |
| State Management | Zustand | Global state |
| Type Safety | TypeScript 5+ | Type checking |
| Canvas Library | @xyflow/react | Visual graph editor |
| Forms | React Hook Form + Zod | Form handling |
| Styling | Tailwind CSS | UI styling |
| Build Tool | Vite | Fast development |
| Backend Framework | Spring Boot 3.x | REST API |
| Language | Java 21 | Backend logic |
| Validation | JSON Schema | Config validation |
| Persistence | PostgreSQL + JPA | Data storage |
| DSL | Serverless Workflow Spec | Workflow definition |

---

## 10. Open Questions & Decisions

| Question | Options | Recommendation |
|----------|---------|----------------|
| Real-time collaboration? | Yjs vs. custom vs. none | Defer to Phase 2+ |
| Backend DSL validation? | Parser-based vs. structural | Use SDK validator |
| Node versioning? | Semver vs. integer | Semver for plugins |
| Expression language? | JSONata vs. jq vs. custom | Support JSONata first |
| Multi-tenant? | Org-based vs. standalone | Start single-tenant |
