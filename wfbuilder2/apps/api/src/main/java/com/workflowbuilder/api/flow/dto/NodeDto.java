package com.workflowbuilder.api.flow.dto;

import java.util.Map;

public record NodeDto(
    String id,
    String type,
    String name,
    PositionDto position,
    Map<String, Object> config,
    Integer timeout,
    RetryPolicyDto retryPolicy
) {}
