/**
 * Node Registry Implementation
 *
 * Concrete implementation of the NodeRegistry interface.
 * Provides registration, lookup, and categorization of node definitions.
 */

import type { NodeDefinition, NodeCategory, NodeRegistry } from './node-definition.js';
import { BuiltInNodes, getAllBuiltInNodes } from '../nodes/index.js';

// Console declaration for non-DOM environments
declare const console: { warn(...args: unknown[]): void };

/**
 * Default node registry implementation
 */
export class DefaultNodeRegistry implements NodeRegistry {
  private definitions: Map<string, NodeDefinition> = new Map();

  constructor() {
    // Register built-in nodes by default
    this.registerBuiltInNodes();
  }

  /**
   * Register a node definition
   */
  register(definition: NodeDefinition): void {
    if (!definition.type) {
      throw new Error('Node definition must have a type');
    }

    if (this.definitions.has(definition.type)) {
      console.warn(`Node type "${definition.type}" is already registered. Overwriting.`);
    }

    this.definitions.set(definition.type, definition);
  }

  /**
   * Get a node definition by type
   */
  get(type: string): NodeDefinition | undefined {
    return this.definitions.get(type);
  }

  /**
   * Get all registered node definitions
   */
  getAll(): NodeDefinition[] {
    return Array.from(this.definitions.values());
  }

  /**
   * Get node definitions by category
   */
  getByCategory(category: NodeCategory): NodeDefinition[] {
    return this.getAll().filter((def) => def.category === category);
  }

  /**
   * Check if a node type is registered
   */
  has(type: string): boolean {
    return this.definitions.has(type);
  }

  /**
   * Unregister a node type
   */
  unregister(type: string): void {
    this.definitions.delete(type);
  }

  /**
   * Get available categories with their nodes
   */
  getCategories(): Map<NodeCategory, NodeDefinition[]> {
    const categories = new Map<NodeCategory, NodeDefinition[]>();

    for (const def of this.definitions.values()) {
      const existing = categories.get(def.category) || [];
      existing.push(def);
      categories.set(def.category, existing);
    }

    return categories;
  }

  /**
   * Get nodes that can be workflow start points
   */
  getStartNodes(): NodeDefinition[] {
    return this.getAll().filter((def) => def.graph.canStart);
  }

  /**
   * Get nodes that can be workflow end points
   */
  getEndNodes(): NodeDefinition[] {
    return this.getAll().filter((def) => def.graph.canEnd);
  }

  /**
   * Clear all registered nodes (except built-ins if specified)
   */
  clear(keepBuiltIns = true): void {
    if (keepBuiltIns) {
      const builtInTypes = Object.keys(BuiltInNodes);
      for (const type of this.definitions.keys()) {
        if (!builtInTypes.includes(type)) {
          this.definitions.delete(type);
        }
      }
    } else {
      this.definitions.clear();
    }
  }

  /**
   * Register built-in nodes
   */
  private registerBuiltInNodes(): void {
    for (const node of getAllBuiltInNodes()) {
      this.definitions.set(node.type, node);
    }
  }
}

/**
 * Global singleton instance of the node registry
 */
let globalRegistry: DefaultNodeRegistry | null = null;

/**
 * Get the global node registry instance
 */
export function getGlobalRegistry(): DefaultNodeRegistry {
  if (!globalRegistry) {
    globalRegistry = new DefaultNodeRegistry();
  }
  return globalRegistry;
}

/**
 * Reset the global registry (useful for testing)
 */
export function resetGlobalRegistry(): void {
  globalRegistry = null;
}
