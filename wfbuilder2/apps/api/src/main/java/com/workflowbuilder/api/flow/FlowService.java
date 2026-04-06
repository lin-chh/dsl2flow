package com.workflowbuilder.api.flow;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.workflowbuilder.api.domain.entity.FlowEntity;
import com.workflowbuilder.api.domain.entity.FlowVersionEntity;
import com.workflowbuilder.api.domain.repository.FlowRepository;
import com.workflowbuilder.api.flow.dto.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service layer for flow operations.
 * Uses repository abstraction for persistence.
 */
@Service
public class FlowService {

    private final FlowRepository flowRepository;
    private final ObjectMapper objectMapper;

    public FlowService(FlowRepository flowRepository, ObjectMapper objectMapper) {
        this.flowRepository = flowRepository;
        this.objectMapper = objectMapper;
    }

    /**
     * List all flows as summaries.
     */
    public List<FlowSummaryDto> listFlows() {
        return flowRepository.findAll().stream()
            .map(this::toSummary)
            .collect(Collectors.toList());
    }

    /**
     * Create a new flow with initial version.
     */
    public FlowDto createFlow(CreateFlowRequest request) {
        FlowEntity flow = new FlowEntity();
        flow.setName(request.name());
        flow.setDescription(request.description());
        flow.setCurrentVersion(request.version() != null ? request.version() : "1.0.0");
        flow.setStartNodeId(request.startNodeId());

        // Convert nodes/edges to JSON for storage
        try {
            if (request.nodes() != null) {
                flow.setEditorModelJson(objectMapper.writeValueAsString(request.nodes()));
            }
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize editor model", e);
        }

        flow.setCreatedAt(Instant.now());
        flow.setUpdatedAt(Instant.now());

        // Create initial version snapshot
        flow.createVersionSnapshot("Initial version");

        FlowEntity saved = flowRepository.save(flow);
        return toDto(saved);
    }

    /**
     * Get a flow by ID.
     */
    public FlowDto getFlow(String id) {
        FlowEntity flow = flowRepository.findById(id)
            .orElseThrow(() -> new FlowNotFoundException(id));
        return toDto(flow);
    }

    /**
     * Get detailed flow including JSON models.
     */
    public FlowDetailDto getFlowDetail(String id) {
        FlowEntity flow = flowRepository.findById(id)
            .orElseThrow(() -> new FlowNotFoundException(id));
        return toDetailDto(flow);
    }

    /**
     * Update a flow and create a new version.
     */
    public FlowDto updateFlow(String id, UpdateFlowRequest request) {
        FlowEntity flow = flowRepository.findById(id)
            .orElseThrow(() -> new FlowNotFoundException(id));

        // Create version snapshot before updating
        flow.createVersionSnapshot("Updated to version " + request.version());

        // Update fields
        if (request.name() != null) {
            flow.setName(request.name());
        }
        if (request.description() != null) {
            flow.setDescription(request.description());
        }
        if (request.version() != null) {
            flow.setCurrentVersion(request.version());
        }
        if (request.startNodeId() != null) {
            flow.setStartNodeId(request.startNodeId());
        }

        // Update editor model if provided
        if (request.nodes() != null || request.edges() != null) {
            try {
                // Merge with existing or create new editor model
                EditorModel model = new EditorModel(
                    request.nodes() != null ? request.nodes() : Collections.emptyList(),
                    request.edges() != null ? request.edges() : Collections.emptyList()
                );
                flow.setEditorModelJson(objectMapper.writeValueAsString(model));
            } catch (JsonProcessingException e) {
                throw new RuntimeException("Failed to serialize editor model", e);
            }
        }

        flow.setUpdatedAt(Instant.now());
        FlowEntity saved = flowRepository.save(flow);
        return toDto(saved);
    }

    /**
     * Delete a flow.
     */
    public void deleteFlow(String id) {
        if (!flowRepository.existsById(id)) {
            throw new FlowNotFoundException(id);
        }
        flowRepository.deleteById(id);
    }

    /**
     * Clone an existing flow.
     */
    public FlowDto cloneFlow(String id) {
        FlowEntity original = flowRepository.findById(id)
            .orElseThrow(() -> new FlowNotFoundException(id));

        FlowEntity cloned = new FlowEntity();
        cloned.setName(original.getName() + " (Copy)");
        cloned.setDescription(original.getDescription());
        cloned.setCurrentVersion(original.getCurrentVersion());
        cloned.setStartNodeId(original.getStartNodeId());
        cloned.setEditorModelJson(original.getEditorModelJson());
        cloned.setCanonicalModelJson(original.getCanonicalModelJson());
        cloned.setExportedDslJson(original.getExportedDslJson());
        cloned.setDslFormat(original.getDslFormat());
        cloned.setCreatedAt(Instant.now());
        cloned.setUpdatedAt(Instant.now());

        cloned.createVersionSnapshot("Cloned from " + original.getId());

        FlowEntity saved = flowRepository.save(cloned);
        return toDto(saved);
    }

    /**
     * Get version history for a flow.
     */
    public FlowVersionListDto getFlowVersions(String id) {
        FlowEntity flow = flowRepository.findById(id)
            .orElseThrow(() -> new FlowNotFoundException(id));

        List<FlowVersionDto> versionDtos = flow.getVersions().stream()
            .map(this::toVersionDto)
            .collect(Collectors.toList());

        return new FlowVersionListDto(
            flow.getId(),
            flow.getName(),
            flow.getCurrentVersion(),
            versionDtos.size(),
            versionDtos
        );
    }

    /**
     * Get a specific version of a flow.
     */
    public FlowDetailDto getFlowVersion(String flowId, String versionId) {
        FlowEntity flow = flowRepository.findById(flowId)
            .orElseThrow(() -> new FlowNotFoundException(flowId));

        FlowVersionEntity version = flow.getVersions().stream()
            .filter(v -> v.getVersionId().equals(versionId))
            .findFirst()
            .orElseThrow(() -> new FlowNotFoundException("Version " + versionId + " not found"));

        return versionToDetailDto(version, flow);
    }

    /**
     * Validate a workflow.
     */
    public ValidateFlowResponse validateFlow(String id, ValidateFlowRequest request) {
        FlowEntity flow = null;
        String editorModel = null;

        // Use provided JSON or load from storage
        if (request.editorModelJson() != null) {
            editorModel = request.editorModelJson();
        } else if (id != null) {
            flow = flowRepository.findById(id)
                .orElseThrow(() -> new FlowNotFoundException(id));
            editorModel = flow.getEditorModelJson();
        }

        // Basic validation - check for required fields
        List<ValidationErrorDto> errors = new java.util.ArrayList<>();
        List<ValidationWarningDto> warnings = new java.util.ArrayList<>();

        if (editorModel == null || editorModel.isBlank()) {
            errors.add(new ValidationErrorDto(
                "MISSING_EDITOR_MODEL",
                "Editor model is required",
                null,
                null,
                "error"
            ));
        } else {
            try {
                // Try to parse the JSON
                objectMapper.readTree(editorModel);

                // TODO: Add more sophisticated validation
                // - Check for valid node types
                // - Validate connections
                // - Check for start node
                // - Validate against canonical model schema

            } catch (JsonProcessingException e) {
                errors.add(new ValidationErrorDto(
                    "INVALID_JSON",
                    "Editor model is not valid JSON: " + e.getMessage(),
                    null,
                    null,
                    "error"
                ));
            }
        }

        return new ValidateFlowResponse(
            errors.isEmpty(),
            id,
            flow != null ? flow.getCurrentVersion() : null,
            errors,
            warnings
        );
    }

    /**
     * Export a flow to DSL format.
     */
    public ExportFlowResponse exportFlow(String id, ExportFlowRequest request) {
        FlowEntity flow = flowRepository.findById(id)
            .orElseThrow(() -> new FlowNotFoundException(id));

        String format = request.format() != null ? request.format() : "serverless-workflow";
        String content;
        String contentType;
        String extension;

        // Use cached export if available and format matches
        if (format.equals(flow.getDslFormat()) && flow.getExportedDslJson() != null) {
            content = flow.getExportedDslJson();
        } else {
            // Generate export from canonical model or editor model
            content = generateExport(flow, format);

            // Cache the export
            flow.setExportedDslJson(content);
            flow.setDslFormat(format);
            flowRepository.save(flow);
        }

        switch (format) {
            case "serverless-workflow":
                contentType = "application/json";
                extension = "json";
                break;
            case "bpmn":
                contentType = "application/xml";
                extension = "bpmn";
                break;
            case "yaml":
            case "yml":
                contentType = "application/x-yaml";
                extension = "yaml";
                break;
            default:
                contentType = "application/json";
                extension = "json";
        }

        String filename = flow.getName().toLowerCase().replaceAll("\\s+", "-") + "." + extension;

        return new ExportFlowResponse(
            flow.getId(),
            flow.getName(),
            flow.getCurrentVersion(),
            format,
            contentType,
            content,
            filename,
            Collections.emptyList()
        );
    }

    /**
     * Generate DSL export from flow entity.
     * This is a placeholder - actual implementation would use the canonical model
     * and transform it to the target DSL format.
     */
    private String generateExport(FlowEntity flow, String format) {
        // TODO: Integrate with the actual DSL exporter
        // For now, return a placeholder structure

        StringBuilder sb = new StringBuilder();
        sb.append("{\n");
        sb.append("  \"id\": \"").append(flow.getId()).append("\",\n");
        sb.append("  \"name\": \"").append(flow.getName()).append("\",\n");
        sb.append("  \"version\": \"").append(flow.getCurrentVersion()).append("\",\n");
        sb.append("  \"description\": \"").append(flow.getDescription() != null ? flow.getDescription() : "").append("\",\n");
        sb.append("  \"format\": \"").append(format).append("\",\n");
        sb.append("  \"exportedAt\": \"").append(Instant.now().toString()).append("\",\n");
        sb.append("  \"editorModel\": ");

        if (flow.getEditorModelJson() != null) {
            sb.append(flow.getEditorModelJson());
        } else {
            sb.append("null");
        }

        sb.append("\n}");

        return sb.toString();
    }

    // Helper methods for DTO conversion

    private FlowSummaryDto toSummary(FlowEntity flow) {
        return new FlowSummaryDto(
            flow.getId(),
            flow.getName(),
            flow.getDescription(),
            flow.getCurrentVersion(),
            flow.getUpdatedAt().toString()
        );
    }

    private FlowDto toDto(FlowEntity flow) {
        // Parse editor model to extract nodes/edges
        List<NodeDto> nodes = Collections.emptyList();
        List<EdgeDto> edges = Collections.emptyList();

        if (flow.getEditorModelJson() != null) {
            try {
                EditorModel model = objectMapper.readValue(flow.getEditorModelJson(), EditorModel.class);
                nodes = model.nodes != null ? model.nodes : Collections.emptyList();
                edges = model.edges != null ? model.edges : Collections.emptyList();
            } catch (JsonProcessingException e) {
                // Log error but don't fail
                System.err.println("Failed to parse editor model for flow " + flow.getId());
            }
        }

        return new FlowDto(
            flow.getId(),
            flow.getName(),
            flow.getDescription(),
            flow.getCurrentVersion(),
            nodes,
            edges,
            flow.getStartNodeId(),
            flow.getCreatedAt().toString(),
            flow.getUpdatedAt().toString()
        );
    }

    private FlowDetailDto toDetailDto(FlowEntity flow) {
        return new FlowDetailDto(
            flow.getId(),
            flow.getName(),
            flow.getDescription(),
            flow.getCurrentVersion(),
            flow.getStartNodeId(),
            flow.getCreatedAt().toString(),
            flow.getUpdatedAt().toString(),
            flow.getEditorModelJson(),
            flow.getCanonicalModelJson(),
            flow.getExportedDslJson(),
            flow.getDslFormat()
        );
    }

    private FlowVersionDto toVersionDto(FlowVersionEntity version) {
        return new FlowVersionDto(
            version.getVersionId(),
            version.getFlowId(),
            version.getVersionNumber(),
            version.getCreatedAt() != null ? version.getCreatedAt().toString() : null,
            version.getChangeDescription(),
            version.getExportedDslJson() != null
        );
    }

    private FlowDetailDto versionToDetailDto(FlowVersionEntity version, FlowEntity flow) {
        return new FlowDetailDto(
            flow.getId(),
            flow.getName(),
            flow.getDescription(),
            version.getVersionNumber(),
            flow.getStartNodeId(),
            version.getCreatedAt() != null ? version.getCreatedAt().toString() : null,
            version.getCreatedAt() != null ? version.getCreatedAt().toString() : null,
            version.getEditorModelJson(),
            version.getCanonicalModelJson(),
            version.getExportedDslJson(),
            version.getDslFormat()
        );
    }

    // Helper class for editor model serialization
    private static class EditorModel {
        public List<NodeDto> nodes;
        public List<EdgeDto> edges;

        public EditorModel() {}

        public EditorModel(List<NodeDto> nodes, List<EdgeDto> edges) {
            this.nodes = nodes;
            this.edges = edges;
        }
    }
}
