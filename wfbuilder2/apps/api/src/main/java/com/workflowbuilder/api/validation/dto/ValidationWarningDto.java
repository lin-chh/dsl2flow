package com.workflowbuilder.api.validation.dto;

public record ValidationWarningDto(
    String type,
    String nodeId,
    String message,
    String code
) {}
