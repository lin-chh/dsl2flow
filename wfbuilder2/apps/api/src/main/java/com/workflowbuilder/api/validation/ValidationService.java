package com.workflowbuilder.api.validation;

import com.workflowbuilder.api.flow.dto.FlowDto;
import com.workflowbuilder.api.flow.dto.NodeDto;
import com.workflowbuilder.api.validation.dto.ValidationErrorDto;
import com.workflowbuilder.api.validation.dto.ValidationResponse;
import com.workflowbuilder.api.validation.dto.ValidationWarningDto;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ValidationService {

    public ValidationResponse validate(FlowDto workflow) {
        List<ValidationErrorDto> errors = new ArrayList<>();
        List<ValidationWarningDto> warnings = new ArrayList<>();

        // Structural validations
        validateStartNode(workflow, errors);
        validateEndNode(workflow, errors);
        validateConnectivity(workflow, errors);
        validateNoOrphanedNodes(workflow, warnings);

        // Config validations (placeholder)
        validateNodeConfigs(workflow, errors, warnings);

        boolean isValid = errors.isEmpty();
        return new ValidationResponse(isValid, errors, warnings);
    }

    public ValidationResponse validateFlow(String flowId) {
        // Placeholder - would fetch flow from database and validate
        return new ValidationResponse(true, List.of(), List.of());
    }

    private void validateStartNode(FlowDto workflow, List<ValidationErrorDto> errors) {
        long startNodeCount = workflow.nodes().stream()
            .filter(n -> "start".equals(n.type()))
            .count();

        if (startNodeCount == 0) {
            errors.add(new ValidationErrorDto(
                "structural",
                null,
                "Workflow must have exactly one start node",
                "E001"
            ));
        } else if (startNodeCount > 1) {
            errors.add(new ValidationErrorDto(
                "structural",
                null,
                "Workflow must have exactly one start node, found " + startNodeCount,
                "E002"
            ));
        }
    }

    private void validateEndNode(FlowDto workflow, List<ValidationErrorDto> errors) {
        long endNodeCount = workflow.nodes().stream()
            .filter(n -> "end".equals(n.type()))
            .count();

        if (endNodeCount == 0) {
            errors.add(new ValidationErrorDto(
                "structural",
                null,
                "Workflow must have at least one end node",
                "E003"
            ));
        }
    }

    private void validateConnectivity(FlowDto workflow, List<ValidationErrorDto> errors) {
        // Check that all nodes (except start) have at least one incoming edge
        Set<String> nodesWithIncoming = workflow.edges().stream()
            .map(e -> e.targetNodeId())
            .collect(Collectors.toSet());

        for (NodeDto node : workflow.nodes()) {
            if (!"start".equals(node.type()) && !nodesWithIncoming.contains(node.id())) {
                errors.add(new ValidationErrorDto(
                    "structural",
                    node.id(),
                    "Node has no incoming connections",
                    "E004"
                ));
            }
        }

        // Check that all nodes (except end) have at least one outgoing edge
        Set<String> nodesWithOutgoing = workflow.edges().stream()
            .map(e -> e.sourceNodeId())
            .collect(Collectors.toSet());

        for (NodeDto node : workflow.nodes()) {
            if (!"end".equals(node.type()) && !nodesWithOutgoing.contains(node.id())) {
                errors.add(new ValidationErrorDto(
                    "structural",
                    node.id(),
                    "Node has no outgoing connections",
                    "E005"
                ));
            }
        }
    }

    private void validateNoOrphanedNodes(FlowDto workflow, List<ValidationWarningDto> warnings) {
        // Nodes that are connected to the main flow are not orphaned
        // This is a simplified check
        Set<String> connectedNodes = workflow.edges().stream()
            .flatMap(e -> java.util.stream.Stream.of(e.sourceNodeId(), e.targetNodeId()))
            .collect(Collectors.toSet());

        for (NodeDto node : workflow.nodes()) {
            if (!"start".equals(node.type()) && !connectedNodes.contains(node.id())) {
                warnings.add(new ValidationWarningDto(
                    "best_practice",
                    node.id(),
                    "Node is not connected to the main workflow",
                    "W001"
                ));
            }
        }
    }

    private void validateNodeConfigs(FlowDto workflow, List<ValidationErrorDto> errors, List<ValidationWarningDto> warnings) {
        // Placeholder for node-specific config validation
        // Would validate each node's config against its JSON schema
    }
}
