package com.workflowbuilder.api.validation.dto;

public record ValidationErrorDto(
    String type,
    String nodeId,
    String message,
    String code
) {}
