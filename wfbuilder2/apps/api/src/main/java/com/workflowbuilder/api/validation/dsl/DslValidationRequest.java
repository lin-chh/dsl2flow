package com.workflowbuilder.api.validation.dsl;

/**
 * Request to validate DSL content.
 */
public record DslValidationRequest(
    String dslContent,
    String format
) {
    public DslValidationRequest {
        if (format == null || format.isBlank()) {
            format = "serverless-workflow";
        }
    }
}
