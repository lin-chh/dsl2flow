package com.workflowbuilder.api.flow.dto;

import java.util.List;

public record UpdateFlowRequest(
    String name,
    String description,
    String version,
    List<NodeDto> nodes,
    List<EdgeDto> edges,
    String startNodeId
) {}
