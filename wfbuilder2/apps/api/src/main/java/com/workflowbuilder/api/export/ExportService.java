package com.workflowbuilder.api.export;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import com.fasterxml.jackson.dataformat.yaml.YAMLGenerator;
import com.workflowbuilder.api.export.dto.*;
import com.workflowbuilder.api.flow.dto.FlowDto;
import com.workflowbuilder.api.flow.dto.NodeDto;
import com.workflowbuilder.api.validation.dsl.DslValidationResponse;
import com.workflowbuilder.api.validation.dsl.DslValidatorService;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ExportService {

    private final ObjectMapper yamlMapper;
    private final ObjectMapper jsonMapper;
    private final DslValidatorService validatorService;

    public ExportService(DslValidatorService validatorService) {
        this.jsonMapper = new ObjectMapper();
        this.validatorService = validatorService;

        YAMLFactory yamlFactory = new YAMLFactory()
            .enable(YAMLGenerator.Feature.MINIMIZE_QUOTES)
            .disable(YAMLGenerator.Feature.WRITE_DOC_START_MARKER);
        this.yamlMapper = new ObjectMapper(yamlFactory);
    }

    public List<ExportFormatDto> getSupportedFormats() {
        return List.of(
            new ExportFormatDto(
                "serverless-workflow",
                "Serverless Workflow",
                "yaml",
                "application/yaml",
                "CNCF Serverless Workflow Specification"
            ),
            new ExportFormatDto(
                "json",
                "JSON",
                "json",
                "application/json",
                "Raw JSON representation"
            ),
            new ExportFormatDto(
                "bpmn",
                "BPMN 2.0",
                "bpmn",
                "application/xml",
                "Business Process Model and Notation"
            )
        );
    }

    public ExportResponseDto exportWorkflow(ExportRequestDto request) {
        String format = request.format();
        FlowDto workflow = request.workflow();

        return switch (format) {
            case "serverless-workflow" -> exportToServerlessWorkflow(workflow, request.options());
            case "json" -> exportToJson(workflow, request.options());
            case "bpmn" -> exportToBpmn(workflow, request.options());
            default -> throw new UnsupportedFormatException(format);
        };
    }

    private ExportResponseDto exportToServerlessWorkflow(FlowDto workflow, Map<String, Object> options) {
        try {
            Map<String, Object> dsl = new LinkedHashMap<>();

            // Metadata
            dsl.put("id", workflow.id());
            dsl.put("name", workflow.name());
            dsl.put("version", workflow.version());
            dsl.put("specVersion", "1.0.0");

            // Start state
            String startState = workflow.startNodeId() != null
                ? findNodeName(workflow, workflow.startNodeId())
                : "start";
            dsl.put("start", startState);

            // States
            List<Map<String, Object>> states = new ArrayList<>();
            for (NodeDto node : workflow.nodes()) {
                states.add(transformNodeToState(node, workflow));
            }
            dsl.put("states", states);

            String content = yamlMapper.writeValueAsString(dsl);

            return new ExportResponseDto(
                "serverless-workflow",
                content,
                "application/yaml",
                List.of()
            );
        } catch (Exception e) {
            throw new ExportException("Failed to export to Serverless Workflow", e);
        }
    }

    private ExportResponseDto exportToJson(FlowDto workflow, Map<String, Object> options) {
        try {
            String content = jsonMapper.writerWithDefaultPrettyPrinter()
                .writeValueAsString(workflow);

            return new ExportResponseDto(
                "json",
                content,
                "application/json",
                List.of()
            );
        } catch (Exception e) {
            throw new ExportException("Failed to export to JSON", e);
        }
    }

    private ExportResponseDto exportToBpmn(FlowDto workflow, Map<String, Object> options) {
        // Placeholder - BPMN export would require a more complex implementation
        return new ExportResponseDto(
            "bpmn",
            "<!-- BPMN export not yet implemented -->",
            "application/xml",
            List.of(new ExportWarningDto("BPMN export is not yet implemented", null, "E001"))
        );
    }

    private Map<String, Object> transformNodeToState(NodeDto node, FlowDto workflow) {
        Map<String, Object> state = new LinkedHashMap<>();
        state.put("name", node.name());

        switch (node.type()) {
            case "start" -> {
                state.put("type", "operation");
                state.put("actions", List.of());
            }
            case "end" -> {
                state.put("type", "end");
            }
            case "task" -> {
                state.put("type", "operation");
                state.put("actions", List.of(
                    Map.of("name", "execute", "functionRef", node.config() != null ?
                        node.config().getOrDefault("function", "defaultFunction") : "defaultFunction")
                ));
            }
            case "condition" -> {
                state.put("type", "switch");
                state.put("dataConditions", List.of());
            }
            case "sleep" -> {
                state.put("type", "sleep");
                state.put("duration", node.config() != null ?
                    node.config().getOrDefault("duration", "PT1M") : "PT1M");
            }
            default -> {
                state.put("type", "operation");
            }
        }

        // Add transitions based on edges
        List<Map<String, String>> transitions = findTransitions(node.id(), workflow);
        if (!transitions.isEmpty()) {
            if (transitions.size() == 1) {
                state.put("transition", transitions.get(0).get("target"));
            } else {
                state.put("transitions", transitions);
            }
        }

        return state;
    }

    private List<Map<String, String>> findTransitions(String nodeId, FlowDto workflow) {
        List<Map<String, String>> transitions = new ArrayList<>();
        for (var edge : workflow.edges()) {
            if (edge.sourceNodeId().equals(nodeId)) {
                Map<String, String> transition = new LinkedHashMap<>();
                transition.put("target", findNodeName(workflow, edge.targetNodeId()));
                if (edge.condition() != null) {
                    transition.put("condition", edge.condition());
                }
                transitions.add(transition);
            }
        }
        return transitions;
    }

    private String findNodeName(FlowDto workflow, String nodeId) {
        return workflow.nodes().stream()
            .filter(n -> n.id().equals(nodeId))
            .findFirst()
            .map(NodeDto::name)
            .orElse(nodeId);
    }

    /**
     * Export workflow with schema validation.
     *
     * @param request the export request
     * @return export response with validation results
     */
    public ExportResponseWithValidationDto exportWithValidation(ExportRequestDto request) {
        // First perform the export
        ExportResponseDto export = exportWorkflow(request);

        // Convert YAML to JSON if needed for validation
        String contentToValidate = export.content();
        if ("serverless-workflow".equals(export.format()) && export.contentType().contains("yaml")) {
            try {
                // Parse YAML and convert to JSON string for validation
                Object yamlContent = yamlMapper.readValue(export.content(), Object.class);
                contentToValidate = jsonMapper.writeValueAsString(yamlContent);
            } catch (Exception e) {
                // If conversion fails, use original content
                contentToValidate = export.content();
            }
        }

        // Validate the exported content
        var validationResult = validatorService.validate(contentToValidate, export.format());

        DslValidationResponse validation = new DslValidationResponse(
            validationResult.valid(),
            export.format(),
            validatorService.getSchemaVersion(),
            validationResult.issues()
        );

        return ExportResponseWithValidationDto.from(export, validation);
    }
}
