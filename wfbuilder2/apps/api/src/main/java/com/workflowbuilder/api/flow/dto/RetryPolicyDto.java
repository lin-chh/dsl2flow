package com.workflowbuilder.api.flow.dto;

public record RetryPolicyDto(
    int maxAttempts,
    long delay,
    double backoffMultiplier
) {}
