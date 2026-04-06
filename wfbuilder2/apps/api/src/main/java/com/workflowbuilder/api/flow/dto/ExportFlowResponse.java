package com.workflowbuilder.api.flow.dto;

import java.util.List;

/**
 * Response DTO for workflow export.
 */
public record ExportFlowResponse(
    String flowId,
    String flowName,
    String version,
    String format,
    String contentType,
    String content,          // The exported DSL JSON/YAML
    String filename,
    List<ExportWarningDto> warnings
) {}
