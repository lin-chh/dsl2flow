package com.workflowbuilder.api.flow.dto;

/**
 * Represents a warning during export.
 */
public record ExportWarningDto(
    String code,
    String message,
    String nodeId,
    String suggestion
) {}
