package com.workflowbuilder.api.export.dto;

import com.workflowbuilder.api.validation.dsl.DslValidationResponse;

import java.util.List;

/**
 * Extended export response that includes validation results.
 */
public record ExportResponseWithValidationDto(
    String format,
    String content,
    String contentType,
    List<ExportWarningDto> warnings,
    DslValidationResponse validation
) {
    /**
     * Creates a response from a basic export response plus validation.
     */
    public static ExportResponseWithValidationDto from(
            ExportResponseDto export,
            DslValidationResponse validation) {
        return new ExportResponseWithValidationDto(
            export.format(),
            export.content(),
            export.contentType(),
            export.warnings(),
            validation
        );
    }
}
