package com.workflowbuilder.api.flow.dto;

import java.util.List;

/**
 * Response DTO for workflow validation.
 */
public record ValidateFlowResponse(
    boolean valid,
    String flowId,
    String version,
    List<ValidationErrorDto> errors,
    List<ValidationWarningDto> warnings
) {}
