package com.workflowbuilder.api.flow.dto;

import java.util.Map;

/**
 * Request DTO for exporting a workflow.
 */
public record ExportFlowRequest(
    String format,           // Target format: "serverless-workflow", "bpmn", "json"
    String version,          // Optional: specific version to export (null for current)
    Map<String, Object> options  // Format-specific options
) {}
