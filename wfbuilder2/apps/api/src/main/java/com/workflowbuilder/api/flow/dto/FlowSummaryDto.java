package com.workflowbuilder.api.flow.dto;

public record FlowSummaryDto(
    String id,
    String name,
    String description,
    String version,
    String updatedAt
) {}
