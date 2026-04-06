package com.workflowbuilder.api.export.dto;

public record ExportWarningDto(
    String message,
    String nodeId,
    String code
) {}
