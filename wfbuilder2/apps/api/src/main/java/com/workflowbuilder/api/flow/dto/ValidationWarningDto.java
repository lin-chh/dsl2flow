package com.workflowbuilder.api.flow.dto;

/**
 * Represents a validation warning in a workflow.
 */
public record ValidationWarningDto(
    String code,
    String message,
    String nodeId,    // Optional: node where warning occurred
    String path,      // Optional: JSON path to warning location
    String suggestion // Optional: suggested fix
) {}
