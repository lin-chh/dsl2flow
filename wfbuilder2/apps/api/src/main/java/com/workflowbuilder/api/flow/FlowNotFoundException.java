package com.workflowbuilder.api.flow;

public class FlowNotFoundException extends RuntimeException {

    public FlowNotFoundException(String flowId) {
        super("Flow not found: " + flowId);
    }
}
