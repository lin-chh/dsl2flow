package com.workflowbuilder.api.domain.entity;

import java.time.Instant;
import java.util.UUID;

/**
 * Domain entity representing a specific version of a workflow.
 * Stores immutable snapshots of workflow data at a point in time.
 */
public class FlowVersionEntity {

    private String versionId;
    private String flowId;
    private String versionNumber;

    // Snapshot of models at this version
    private String editorModelJson;
    private String canonicalModelJson;
    private String exportedDslJson;
    private String dslFormat;

    private Instant createdAt;
    private String changeDescription;

    public FlowVersionEntity() {
        this.versionId = UUID.randomUUID().toString();
    }

    public FlowVersionEntity(String flowId, String versionNumber, String editorModelJson,
                             String canonicalModelJson, String exportedDslJson, String dslFormat,
                             Instant createdAt, String changeDescription) {
        this();
        this.flowId = flowId;
        this.versionNumber = versionNumber;
        this.editorModelJson = editorModelJson;
        this.canonicalModelJson = canonicalModelJson;
        this.exportedDslJson = exportedDslJson;
        this.dslFormat = dslFormat;
        this.createdAt = createdAt;
        this.changeDescription = changeDescription;
    }

    // Getters and Setters

    public String getVersionId() {
        return versionId;
    }

    public void setVersionId(String versionId) {
        this.versionId = versionId;
    }

    public String getFlowId() {
        return flowId;
    }

    public void setFlowId(String flowId) {
        this.flowId = flowId;
    }

    public String getVersionNumber() {
        return versionNumber;
    }

    public void setVersionNumber(String versionNumber) {
        this.versionNumber = versionNumber;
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

    public String getChangeDescription() {
        return changeDescription;
    }

    public void setChangeDescription(String changeDescription) {
        this.changeDescription = changeDescription;
    }

    @Override
    public String toString() {
        return "FlowVersionEntity{" +
            "versionId='" + versionId + '\'' +
            ", flowId='" + flowId + '\'' +
            ", versionNumber='" + versionNumber + '\'' +
            ", createdAt=" + createdAt +
            '}';
    }
}
