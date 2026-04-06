package com.workflowbuilder.api.flow.dto;

import java.util.List;

/**
 * DTO containing a list of versions for a workflow.
 */
public record FlowVersionListDto(
    String flowId,
    String flowName,
    String currentVersion,
    int totalVersions,
    List<FlowVersionDto> versions
) {}
