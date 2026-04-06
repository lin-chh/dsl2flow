package com.workflowbuilder.api.export;

import com.workflowbuilder.api.export.dto.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST controller for workflow export endpoints.
 * Supports multiple export formats with optional schema validation.
 */

@RestController
@RequestMapping("/api/v1/export")
@CrossOrigin(origins = "*")
public class ExportController {

    private final ExportService exportService;

    public ExportController(ExportService exportService) {
        this.exportService = exportService;
    }

    @GetMapping("/formats")
    public ResponseEntity<List<ExportFormatDto>> getSupportedFormats() {
        return ResponseEntity.ok(exportService.getSupportedFormats());
    }

    @PostMapping
    public ResponseEntity<ExportResponseDto> exportWorkflow(@RequestBody ExportRequestDto request) {
        ExportResponseDto result = exportService.exportWorkflow(request);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/download")
    public ResponseEntity<String> exportAndDownload(@RequestBody ExportRequestDto request) {
        ExportResponseDto result = exportService.exportWorkflow(request);

        String extension = getExtensionForFormat(result.format());
        String filename = request.workflow().name() + "." + extension;

        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(MediaType.parseMediaType(result.contentType()))
            .body(result.content());
    }

    /**
     * Export workflow with schema validation.
     *
     * @param request the export request
     * @return export response with validation results
     */
    @PostMapping("/validate")
    public ResponseEntity<ExportResponseWithValidationDto> exportWithValidation(
            @RequestBody ExportRequestDto request) {
        ExportResponseWithValidationDto result = exportService.exportWithValidation(request);
        return ResponseEntity.ok(result);
    }

    private String getExtensionForFormat(String format) {
        return switch (format) {
            case "serverless-workflow" -> "yaml";
            case "bpmn" -> "bpmn";
            case "json" -> "json";
            default -> "txt";
        };
    }
}
