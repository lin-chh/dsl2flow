package com.workflowbuilder.api.export.dto;

import com.workflowbuilder.api.flow.dto.FlowDto;

import java.util.Map;

public record ExportRequestDto(
    String format,
    String version,
    FlowDto workflow,
    Map<String, Object> options
) {}
