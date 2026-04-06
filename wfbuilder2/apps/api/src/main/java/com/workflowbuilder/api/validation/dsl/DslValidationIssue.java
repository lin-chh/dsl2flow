package com.workflowbuilder.api.validation.dsl;

/**
 * Represents a single validation issue found during DSL validation.
 */
public record DslValidationIssue(
    String path,
    String message,
    Severity severity
) {
    public enum Severity {
        ERROR,
        WARNING,
        INFO
    }

    public DslValidationIssue(String path, String message) {
        this(path, message, Severity.ERROR);
    }

    public DslValidationIssue(String path, String message, Severity severity) {
        this.path = path != null ? path : "";
        this.message = message;
        this.severity = severity;
    }
}
