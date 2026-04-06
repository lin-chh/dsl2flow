package com.workflowbuilder.api.validation.dsl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.networknt.schema.JsonSchema;
import com.networknt.schema.JsonSchemaFactory;
import com.networknt.schema.SpecVersion;
import com.networknt.schema.ValidationMessage;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Service for validating DSL content against JSON schemas.
 * Supports multiple schema versions and formats.
 */
@Service
public class DslValidatorService {

    private static final String DEFAULT_SCHEMA_VERSION = "1.0.0";
    private static final String DEFAULT_FORMAT = "serverless-workflow";

    private final ObjectMapper objectMapper;
    private final Map<String, JsonSchema> loadedSchemas = new ConcurrentHashMap<>();

    @Value("classpath:schemas/serverless-workflow-schema.json")
    private Resource serverlessWorkflowSchema;

    @Value("${workflow.schema.version:1.0.0}")
    private String configuredSchemaVersion;

    public DslValidatorService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /**
     * Initialize and cache schemas on startup.
     */
    @PostConstruct
    public void initialize() {
        loadSchema(DEFAULT_FORMAT, serverlessWorkflowSchema);
    }

    /**
     * Validate DSL content against the appropriate schema.
     *
     * @param content the DSL content (JSON string)
     * @param format the DSL format (e.g., "serverless-workflow")
     * @return validation result
     */
    public DslValidationResult validate(String content, String format) {
        String targetFormat = format != null ? format : DEFAULT_FORMAT;

        // Check if we have a schema for this format
        JsonSchema schema = getSchema(targetFormat);
        if (schema == null) {
            return DslValidationResult.failure(List.of(
                new DslValidationIssue(
                    "",
                    "Unknown DSL format: " + targetFormat,
                    DslValidationIssue.Severity.ERROR
                )
            ));
        }

        try {
            // Parse the content
            JsonNode jsonNode = objectMapper.readTree(content);

            // Validate against schema
            Set<ValidationMessage> validationMessages = schema.validate(jsonNode);

            if (validationMessages.isEmpty()) {
                return DslValidationResult.success();
            }

            // Convert validation messages to issues
            List<DslValidationIssue> issues = new ArrayList<>();
            for (ValidationMessage message : validationMessages) {
                issues.add(new DslValidationIssue(
                    message.getEvaluationPath().toString(),
                    message.getMessage(),
                    mapSeverity(message.getType())
                ));
            }

            return DslValidationResult.failure(issues);

        } catch (IOException e) {
            return DslValidationResult.failure(List.of(
                new DslValidationIssue(
                    "",
                    "Invalid JSON: " + e.getMessage(),
                    DslValidationIssue.Severity.ERROR
                )
            ));
        }
    }

    /**
     * Validate with the default format (serverless-workflow).
     */
    public DslValidationResult validate(String content) {
        return validate(content, DEFAULT_FORMAT);
    }

    /**
     * Get the currently configured schema version.
     */
    public String getSchemaVersion() {
        return configuredSchemaVersion != null ? configuredSchemaVersion : DEFAULT_SCHEMA_VERSION;
    }

    /**
     * Get supported DSL formats.
     */
    public List<String> getSupportedFormats() {
        return List.of(DEFAULT_FORMAT);
    }

    /**
     * Reload schemas (useful for testing or runtime updates).
     */
    public void reloadSchemas() {
        loadedSchemas.clear();
        initialize();
    }

    /**
     * Load a schema from a resource file.
     */
    private void loadSchema(String format, Resource resource) {
        if (!resource.exists()) {
            throw new IllegalStateException("Schema resource not found: " + resource.getFilename());
        }

        try {
            JsonSchemaFactory factory = JsonSchemaFactory.getInstance(SpecVersion.VersionFlag.V7);
            JsonSchema schema = factory.getSchema(resource.getInputStream());
            loadedSchemas.put(format, schema);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load schema for format: " + format, e);
        }
    }

    /**
     * Get a cached schema or null if not found.
     */
    private JsonSchema getSchema(String format) {
        return loadedSchemas.get(format);
    }

    /**
     * Map schema validation severity to our severity enum.
     */
    private DslValidationIssue.Severity mapSeverity(String type) {
        if (type == null) {
            return DslValidationIssue.Severity.ERROR;
        }

        return switch (type.toLowerCase()) {
            case "warning" -> DslValidationIssue.Severity.WARNING;
            case "info" -> DslValidationIssue.Severity.INFO;
            default -> DslValidationIssue.Severity.ERROR;
        };
    }
}
