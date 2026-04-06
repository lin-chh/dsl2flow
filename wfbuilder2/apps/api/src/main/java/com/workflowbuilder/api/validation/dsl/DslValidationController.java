package com.workflowbuilder.api.validation.dsl;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller for DSL validation endpoints.
 */
@RestController
@RequestMapping("/api/v1/validate")
@CrossOrigin(origins = "*")
public class DslValidationController {

    private final DslValidatorService validatorService;

    public DslValidationController(DslValidatorService validatorService) {
        this.validatorService = validatorService;
    }

    /**
     * Validate DSL content against the Serverless Workflow schema.
     */
    @PostMapping
    public ResponseEntity<DslValidationResponse> validateDsl(@RequestBody DslValidationRequest request) {
        DslValidationResult result = validatorService.validate(
            request.dslContent(),
            request.format()
        );

        DslValidationResponse response = new DslValidationResponse(
            result.valid(),
            request.format(),
            validatorService.getSchemaVersion(),
            result.issues()
        );

        return ResponseEntity.ok(response);
    }

    /**
     * Validate DSL content with explicit format parameter.
     */
    @PostMapping("/{format}")
    public ResponseEntity<DslValidationResponse> validateDslWithFormat(
            @PathVariable String format,
            @RequestBody String dslContent) {
        DslValidationResult result = validatorService.validate(dslContent, format);

        DslValidationResponse response = new DslValidationResponse(
            result.valid(),
            format,
            validatorService.getSchemaVersion(),
            result.issues()
        );

        return ResponseEntity.ok(response);
    }

    /**
     * Get supported validation formats.
     */
    @GetMapping("/formats")
    public ResponseEntity<java.util.List<String>> getSupportedFormats() {
        return ResponseEntity.ok(validatorService.getSupportedFormats());
    }

    /**
     * Get current schema version.
     */
    @GetMapping("/schema-version")
    public ResponseEntity<String> getSchemaVersion() {
        return ResponseEntity.ok(validatorService.getSchemaVersion());
    }
}
