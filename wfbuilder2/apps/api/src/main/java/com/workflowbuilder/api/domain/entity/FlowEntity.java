package com.workflowbuilder.api.domain.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Domain entity representing a workflow flow.
 * Stores both editor model and canonical model for persistence.
 */
public class FlowEntity {

    private String id;
    private String name;
    private String description;
    private String currentVersion;
    private String startNodeId;

    // Editor model JSON (React Flow format)
    private String editorModelJson;

    // Canonical model JSON (internal standard format)
    private String canonicalModelJson;

    // Cached exported DSL JSON (Serverless Workflow, etc.)
    private String exportedDslJson;
    private String dslFormat; // e.g., "serverless-workflow", "bpmn"

    private Instant createdAt;
    private Instant updatedAt;

    // Version history
    private final List<FlowVersionEntity> versions = new ArrayList<>();

    public FlowEntity() {
        this.id = UUID.randomUUID().toString();
        this.currentVersion = "1.0.0";
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public FlowEntity(String name, String description, String editorModelJson, String canonicalModelJson) {
        this();
        this.name = name;
        this.description = description;
        this.editorModelJson = editorModelJson;
        this.canonicalModelJson = canonicalModelJson;
    }

    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCurrentVersion() {
        return currentVersion;
    }

    public void setCurrentVersion(String currentVersion) {
        this.currentVersion = currentVersion;
    }

    public String getStartNodeId() {
        return startNodeId;
    }

    public void setStartNodeId(String startNodeId) {
        this.startNodeId = startNodeId;
    }

    public String getEditorModelJson() {
        return editorModelJson;
    }

    public void setEditorModelJson(String editorModelJson) {
        this.editorModelJson = editorModelJson;
    }

    public String getCanonicalModelJson() {
        return canonicalModelJson;
    }

    public void setCanonicalModelJson(String canonicalModelJson) {
        this.canonicalModelJson = canonicalModelJson;
    }

    public String getExportedDslJson() {
        return exportedDslJson;
    }

    public void setExportedDslJson(String exportedDslJson) {
        this.exportedDslJson = exportedDslJson;
    }

    public String getDslFormat() {
        return dslFormat;
    }

    public void setDslFormat(String dslFormat) {
        this.dslFormat = dslFormat;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<FlowVersionEntity> getVersions() {
        return Collections.unmodifiableList(versions);
    }

    /**
     * Add a new version to the history.
     */
    public void addVersion(FlowVersionEntity version) {
        versions.add(version);
    }

    /**
     * Create a snapshot of the current state as a version.
     */
    public FlowVersionEntity createVersionSnapshot(String changeDescription) {
        FlowVersionEntity version = new FlowVersionEntity(
            this.id,
            this.currentVersion,
            this.editorModelJson,
            this.canonicalModelJson,
            this.exportedDslJson,
            this.dslFormat,
            Instant.now(),
            changeDescription
        );
        versions.add(version);
        return version;
    }

    @Override
    public String toString() {
        return "FlowEntity{" +
            "id='" + id + '\'' +
            ", name='" + name + '\'' +
            ", version='" + currentVersion + '\'' +
            ", createdAt=" + createdAt +
            ", updatedAt=" + updatedAt +
            '}';
    }
}
