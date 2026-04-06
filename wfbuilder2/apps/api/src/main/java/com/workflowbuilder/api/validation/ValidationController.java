package com.workflowbuilder.api.validation;

import com.workflowbuilder.api.flow.dto.FlowDto;
import com.workflowbuilder.api.validation.dto.ValidationRequest;
import com.workflowbuilder.api.validation.dto.ValidationResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/validation")
@CrossOrigin(origins = "*")
public class ValidationController {

    private final ValidationService validationService;

    public ValidationController(ValidationService validationService) {
        this.validationService = validationService;
    }

    @PostMapping
    public ResponseEntity<ValidationResponse> validate(@RequestBody ValidationRequest request) {
        ValidationResponse result = validationService.validate(request.workflow());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/flows/{id}")
    public ResponseEntity<ValidationResponse> validateFlow(@PathVariable String id) {
        // Would fetch flow by ID and validate
        ValidationResponse result = validationService.validateFlow(id);
        return ResponseEntity.ok(result);
    }
}
