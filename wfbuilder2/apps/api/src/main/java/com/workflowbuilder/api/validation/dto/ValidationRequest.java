package com.workflowbuilder.api.validation.dto;

import com.workflowbuilder.api.flow.dto.FlowDto;

public record ValidationRequest(
    FlowDto workflow
) {}
