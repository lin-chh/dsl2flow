package com.workflowbuilder.api.flow.dto;

/**
 * Extended DTO with full workflow details including stored JSON models.
 */
public record FlowDetailDto(
    String id,
    String name,
    String description,
    String version,
    String startNodeId,
    String createdAt,
    String updatedAt,
    String editorModelJson,    // React Flow editor model
    String canonicalModelJson, // Internal canonical format
    String exportedDslJson,    // Cached DSL export
    String dslFormat           // e.g., "serverless-workflow"
) {}
