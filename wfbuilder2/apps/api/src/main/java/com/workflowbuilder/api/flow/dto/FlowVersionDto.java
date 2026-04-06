package com.workflowbuilder.api.flow.dto;

/**
 * DTO representing a specific version of a workflow.
 */
public record FlowVersionDto(
    String versionId,
    String flowId,
    String versionNumber,
    String createdAt,
    String changeDescription,
    boolean hasDslExport
) {}
