/**
 * Frontend Node Registry
 *
 * Manages node type definitions for the workflow builder UI.
 * Provides runtime registration and discovery of node plugins.
 */

import type {
  NodeCategory,
  ValidationIssue,
  NodeValidationContext,
  NodeDslContext,
  PortDefinition,
} from '@workflow-builder/shared-types'

/**
 * Node type definition with UI-specific extensions
 */
export interface UINodeDefinition {
  /** Unique type identifier */
  type: string

  /** Display label */
  label: string

  /** Category for palette organization */
  category: NodeCategory

  /** Description */
  description?: string

  /** Icon name (Lucide icon) */
  icon: string

  /** Create default data for new node */
  createDefaultData(): Record<string, unknown>

  /** Editor configuration */
  editor: {
    /** JSON Schema for form generation */
    formSchema: JSONSchema
    /** UI Schema for form layout */
    uiSchema?: UiSchema
  }

  /** Graph/canvas configuration */
  graph: {
    /** Input ports - static or dynamic based on config */
    inputs: PortDefinition[] | ((config: Record<string, unknown>) => PortDefinition[])
    /** Output ports - static or dynamic based on config */
    outputs: PortDefinition[] | ((config: Record<string, unknown>) => PortDefinition[])
    /** Can this node start a workflow? */
    canStart?: boolean
    /** Can this node end a workflow? */
    canEnd?: boolean
    /** Visual styling */
    style?: {
      backgroundColor?: string
      borderColor?: string
      textColor?: string
      shape?: 'rectangle' | 'rounded' | 'diamond' | 'circle'
    }
  }

  /** Validation hook */
  validate?(context: NodeValidationContext): ValidationIssue[]

  /** DSL transformation hook */
  toDsl?(context: NodeDslContext): unknown
}

/**
 * JSON Schema for forms
 */
export interface JSONSchema {
  type: 'object'
  title?: string
  description?: string
  properties?: Record<string, JSONSchemaProperty>
  required?: string[]
}

export interface JSONSchemaProperty {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array' | 'null'
  title?: string
  description?: string
  default?: unknown
  enum?: unknown[]
  format?: string
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  items?: JSONSchemaProperty
  properties?: Record<string, JSONSchemaProperty>
}

/**
 * UI Schema for form customization
 */
export interface UiSchema {
  'ui:order'?: string[]
  'ui:submitButtonOptions'?: {
    submitText?: string
    norender?: boolean
  }
  [propertyName: string]: UiSchemaProperty | string[] | Record<string, unknown> | undefined
}

export interface UiSchemaProperty {
  'ui:widget'?: 'text' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'code' | 'json' | 'hidden'
  'ui:placeholder'?: string
  'ui:help'?: string
  'ui:disabled'?: boolean
  'ui:readonly'?: boolean
  'ui:classNames'?: string
  'ui:options'?: Record<string, unknown>
}

/**
 * Node registry interface
 */
export interface INodeRegistry {
  /** Register a new node type */
  register(definition: UINodeDefinition): void

  /** Get node definition by type */
  get(type: string): UINodeDefinition | undefined

  /** Check if node type exists */
  has(type: string): boolean

  /** List all registered nodes */
  listNodes(): UINodeDefinition[]

  /** List nodes by category */
  listNodesByCategory(category: NodeCategory): UINodeDefinition[]

  /** Get all categories with their nodes */
  getCategories(): Map<NodeCategory, UINodeDefinition[]>

  /** Unregister a node type */
  unregister(type: string): void

  /** Clear all registrations */
  clear(): void
}

/**
 * Default implementation of node registry
 */
class NodeRegistryImpl implements INodeRegistry {
  private definitions = new Map<string, UINodeDefinition>()

  register(definition: UINodeDefinition): void {
    if (!definition.type) {
      throw new Error('Node definition must have a type')
    }

    if (this.definitions.has(definition.type)) {
      console.warn(`[NodeRegistry] Node type "${definition.type}" already registered. Overwriting.`)
    }

    this.definitions.set(definition.type, definition)
    console.log(`[NodeRegistry] Registered node type: ${definition.type}`)
  }

  get(type: string): UINodeDefinition | undefined {
    return this.definitions.get(type)
  }

  has(type: string): boolean {
    return this.definitions.has(type)
  }

  listNodes(): UINodeDefinition[] {
    return Array.from(this.definitions.values())
  }

  listNodesByCategory(category: NodeCategory): UINodeDefinition[] {
    return this.listNodes().filter((node) => node.category === category)
  }

  getCategories(): Map<NodeCategory, UINodeDefinition[]> {
    const categories = new Map<NodeCategory, UINodeDefinition[]>()

    for (const node of this.definitions.values()) {
      const existing = categories.get(node.category) || []
      existing.push(node)
      categories.set(node.category, existing)
    }

    return categories
  }

  unregister(type: string): void {
    this.definitions.delete(type)
  }

  clear(): void {
    this.definitions.clear()
  }
}

// Global singleton instance
let globalRegistry: INodeRegistry | null = null

/**
 * Get the global node registry instance
 */
export function getNodeRegistry(): INodeRegistry {
  if (!globalRegistry) {
    globalRegistry = new NodeRegistryImpl()
  }
  return globalRegistry
}

/**
 * Set a custom registry (useful for testing)
 */
export function setNodeRegistry(registry: INodeRegistry): void {
  globalRegistry = registry
}

/**
 * Reset the global registry
 */
export function resetNodeRegistry(): void {
  globalRegistry = null
}

/**
 * Helper to create a node definition with defaults
 */
export function defineNode(
  type: string,
  label: string,
  category: NodeCategory,
  overrides: Partial<Omit<UINodeDefinition, 'type' | 'label' | 'category'>> = {}
): UINodeDefinition {
  return {
    type,
    label,
    category,
    description: '',
    icon: 'Box',
    createDefaultData: () => ({ label }),
    editor: {
      formSchema: {
        type: 'object',
        properties: {
          label: {
            type: 'string',
            title: 'Label',
            default: label,
          },
        },
      },
    },
    graph: {
      inputs: [{ id: 'input', name: 'Input', dataType: 'any', required: false, multiple: true }],
      outputs: [{ id: 'output', name: 'Output', dataType: 'any', required: false, multiple: true }],
      canStart: false,
      canEnd: false,
    },
    ...overrides,
  }
}
