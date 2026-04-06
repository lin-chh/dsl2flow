package com.workflowbuilder.api.flow.dto;

/**
 * Represents a validation error in a workflow.
 */
public record ValidationErrorDto(
    String code,
    String message,
    String nodeId,    // Optional: node where error occurred
    String path,      // Optional: JSON path to error location
    String severity   // "error", "fatal"
) {}
