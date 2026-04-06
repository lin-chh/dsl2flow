package com.workflowbuilder.api.flow.dto;

/**
 * Request DTO for validating a workflow.
 */
public record ValidateFlowRequest(
    String editorModelJson,    // Optional: validate new content without saving
    String canonicalModelJson  // Optional: validate canonical model
) {}
