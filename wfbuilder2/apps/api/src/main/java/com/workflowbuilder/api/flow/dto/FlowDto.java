package com.workflowbuilder.api.flow.dto;

import java.util.List;
import java.util.Map;

public record FlowDto(
    String id,
    String name,
    String description,
    String version,
    List<NodeDto> nodes,
    List<EdgeDto> edges,
    String startNodeId,
    String createdAt,
    String updatedAt
) {}
