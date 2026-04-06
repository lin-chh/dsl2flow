package com.workflowbuilder.api.validation.dsl;

import java.util.List;

/**
 * Response containing DSL validation results.
 */
public record DslValidationResponse(
    boolean valid,
    String format,
    String schemaVersion,
    List<DslValidationIssue> issues
) {
    /**
     * Creates a successful validation response.
     */
    public static DslValidationResponse success(String format, String schemaVersion) {
        return new DslValidationResponse(true, format, schemaVersion, List.of());
    }

    /**
     * Creates a failed validation response.
     */
    public static DslValidationResponse failure(String format, String schemaVersion, List<DslValidationIssue> issues) {
        return new DslValidationResponse(false, format, schemaVersion, issues);
    }
}
