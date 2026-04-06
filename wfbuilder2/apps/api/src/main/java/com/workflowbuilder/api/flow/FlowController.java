package com.workflowbuilder.api.flow;

import com.workflowbuilder.api.flow.dto.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/flows")
@CrossOrigin(origins = "*")
public class FlowController {

    private final FlowService flowService;

    public FlowController(FlowService flowService) {
        this.flowService = flowService;
    }

    /**
     * List all flows.
     */
    @GetMapping
    public ResponseEntity<List<FlowSummaryDto>> listFlows() {
        return ResponseEntity.ok(flowService.listFlows());
    }

    /**
     * Create a new flow.
     */
    @PostMapping
    public ResponseEntity<FlowDto> createFlow(@RequestBody CreateFlowRequest request) {
        FlowDto created = flowService.createFlow(request);
        return ResponseEntity.ok(created);
    }

    /**
     * Get a flow by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<FlowDto> getFlow(@PathVariable String id) {
        FlowDto flow = flowService.getFlow(id);
        return ResponseEntity.ok(flow);
    }

    /**
     * Get detailed flow including JSON models.
     */
    @GetMapping("/{id}/detail")
    public ResponseEntity<FlowDetailDto> getFlowDetail(@PathVariable String id) {
        FlowDetailDto flow = flowService.getFlowDetail(id);
        return ResponseEntity.ok(flow);
    }

    /**
     * Update a flow.
     */
    @PutMapping("/{id}")
    public ResponseEntity<FlowDto> updateFlow(
            @PathVariable String id,
            @RequestBody UpdateFlowRequest request) {
        FlowDto updated = flowService.updateFlow(id, request);
        return ResponseEntity.ok(updated);
    }

    /**
     * Delete a flow.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFlow(@PathVariable String id) {
        flowService.deleteFlow(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Clone a flow.
     */
    @PostMapping("/{id}/clone")
    public ResponseEntity<FlowDto> cloneFlow(@PathVariable String id) {
        FlowDto cloned = flowService.cloneFlow(id);
        return ResponseEntity.ok(cloned);
    }

    /**
     * Get version history for a flow.
     */
    @GetMapping("/{id}/versions")
    public ResponseEntity<FlowVersionListDto> getFlowVersions(@PathVariable String id) {
        FlowVersionListDto versions = flowService.getFlowVersions(id);
        return ResponseEntity.ok(versions);
    }

    /**
     * Get a specific version of a flow.
     */
    @GetMapping("/{id}/versions/{versionId}")
    public ResponseEntity<FlowDetailDto> getFlowVersion(
            @PathVariable String id,
            @PathVariable String versionId) {
        FlowDetailDto version = flowService.getFlowVersion(id, versionId);
        return ResponseEntity.ok(version);
    }

    /**
     * Validate a workflow.
     */
    @PostMapping("/{id}/validate")
    public ResponseEntity<ValidateFlowResponse> validateFlow(
            @PathVariable String id,
            @RequestBody(required = false) ValidateFlowRequest request) {
        ValidateFlowRequest req = request != null ? request : new ValidateFlowRequest(null, null);
        ValidateFlowResponse response = flowService.validateFlow(id, req);
        return ResponseEntity.ok(response);
    }

    /**
     * Validate workflow content without saving.
     */
    @PostMapping("/validate")
    public ResponseEntity<ValidateFlowResponse> validateFlowContent(
            @RequestBody ValidateFlowRequest request) {
        ValidateFlowResponse response = flowService.validateFlow(null, request);
        return ResponseEntity.ok(response);
    }

    /**
     * Export a flow to DSL format.
     */
    @PostMapping("/{id}/export")
    public ResponseEntity<ExportFlowResponse> exportFlow(
            @PathVariable String id,
            @RequestBody(required = false) ExportFlowRequest request) {
        ExportFlowRequest req = request != null ? request : new ExportFlowRequest("serverless-workflow", null, null);
        ExportFlowResponse response = flowService.exportFlow(id, req);
        return ResponseEntity.ok(response);
    }

    /**
     * Export a flow and download as file.
     */
    @PostMapping("/{id}/export/download")
    public ResponseEntity<String> exportAndDownload(
            @PathVariable String id,
            @RequestBody(required = false) ExportFlowRequest request) {
        ExportFlowRequest req = request != null ? request : new ExportFlowRequest("serverless-workflow", null, null);
        ExportFlowResponse response = flowService.exportFlow(id, req);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + response.filename() + "\"")
                .contentType(MediaType.parseMediaType(response.contentType()))
                .body(response.content());
    }
}
