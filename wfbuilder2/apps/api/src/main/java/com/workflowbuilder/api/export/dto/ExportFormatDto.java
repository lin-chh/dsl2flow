package com.workflowbuilder.api.export.dto;

public record ExportFormatDto(
    String id,
    String name,
    String fileExtension,
    String contentType,
    String description
) {}
