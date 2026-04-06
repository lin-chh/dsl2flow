package com.workflowbuilder.api.validation.dsl;

import java.util.List;

/**
 * Result of DSL validation containing validity status and any issues found.
 */
public record DslValidationResult(
    boolean valid,
    List<DslValidationIssue> issues
) {
    /**
     * Creates a successful validation result with no issues.
     */
    public static DslValidationResult success() {
        return new DslValidationResult(true, List.of());
    }

    /**
     * Creates a failed validation result with the given issues.
     */
    public static DslValidationResult failure(List<DslValidationIssue> issues) {
        return new DslValidationResult(false, issues);
    }

    /**
     * Returns only error-level issues.
     */
    public List<DslValidationIssue> errors() {
        return issues.stream()
            .filter(i -> i.severity() == DslValidationIssue.Severity.ERROR)
            .toList();
    }

    /**
     * Returns only warning-level issues.
     */
    public List<DslValidationIssue> warnings() {
        return issues.stream()
            .filter(i -> i.severity() == DslValidationIssue.Severity.WARNING)
            .toList();
    }
}
