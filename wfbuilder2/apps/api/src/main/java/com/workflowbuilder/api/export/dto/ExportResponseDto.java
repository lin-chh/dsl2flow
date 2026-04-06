package com.workflowbuilder.api.export.dto;

import java.util.List;

public record ExportResponseDto(
    String format,
    String content,
    String contentType,
    List<ExportWarningDto> warnings
) {}
