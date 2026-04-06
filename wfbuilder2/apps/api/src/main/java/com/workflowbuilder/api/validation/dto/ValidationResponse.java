package com.workflowbuilder.api.validation.dto;

import java.util.List;

public record ValidationResponse(
    boolean valid,
    List<ValidationErrorDto> errors,
    List<ValidationWarningDto> warnings
) {}
