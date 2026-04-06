package com.workflowbuilder.api.flow.dto;

public record EdgeDto(
    String id,
    String sourceNodeId,
    String sourcePortId,
    String targetNodeId,
    String targetPortId,
    String condition
) {}
