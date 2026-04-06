# Serverless Workflow DSL Validation API

This document describes the DSL validation endpoints and sample payloads.

## Overview

The validation service validates exported DSL JSON against the CNCF Serverless Workflow Specification schema (v1.0.0).

## Base URL

All endpoints are prefixed with: `/api/v1`

---

## Validation Endpoints

### 1. Validate DSL Content

**POST** `/validate`

Validates raw DSL content against the Serverless Workflow schema.

#### Request

```json
{
  "dslContent": "{\"id\": \"my-workflow\", \"name\": \"My Workflow\", \"version\": \"1.0.0\", \"start\": \"start\", \"states\": [{\"name\": \"start\", \"type\": \"operation\", \"actions\": [{\"name\": \"action1\", \"functionRef\": \"func1\"}], \"end\": true}]}",
  "format": "serverless-workflow"
}
```

#### Response - Valid

```json
{
  "valid": true,
  "format": "serverless-workflow",
  "schemaVersion": "1.0.0",
  "issues": []
}
```

#### Response - Invalid

```json
{
  "valid": false,
  "format": "serverless-workflow",
  "schemaVersion": "1.0.0",
  "issues": [
    {
      "path": "$.states[0].type",
      "message": "$.states[0].type: does not have a value in the enumeration [event, operation, switch, sleep, parallel, foreach, callback, end, inject]",
      "severity": "ERROR"
    },
    {
      "path": "$.version",
      "message": "$.version: does not match the regex pattern ^[0-9]+\\.[0-9]+\\.[0-9]+.*$",
      "severity": "ERROR"
    }
  ]
}
```

---

### 2. Validate with Explicit Format

**POST** `/validate/{format}`

Validates DSL content with the format specified in the URL.

#### Request

**POST** `/validate/serverless-workflow`

```json
{
  "id": "order-processing",
  "name": "Order Processing Workflow",
  "version": "1.0.0",
  "start": "receive-order",
  "states": [
    {
      "name": "receive-order",
      "type": "event",
      "onEvents": [
        {
          "eventRefs": ["OrderReceived"],
          "actions": []
        }
      ],
      "transition": "process-order"
    },
    {
      "name": "process-order",
      "type": "operation",
      "actions": [
        {
          "name": "validate",
          "functionRef": {
            "refName": "validateOrder",
            "arguments": {
              "orderId": "${.order.id}"
            }
          }
        }
      ],
      "end": true
    }
  ],
  "functions": [
    {
      "name": "validateOrder",
      "operation": "https://api.example.com/validate",
      "type": "rest"
    }
  ],
  "events": [
    {
      "name": "OrderReceived",
      "type": "com.example.order.received",
      "source": "order-service"
    }
  ]
}
```

#### Response

```json
{
  "valid": true,
  "format": "serverless-workflow",
  "schemaVersion": "1.0.0",
  "issues": []
}
```

---

### 3. Get Supported Formats

**GET** `/validate/formats`

Returns a list of supported validation formats.

#### Response

```json
[
  "serverless-workflow"
]
```

---

### 4. Get Schema Version

**GET** `/validate/schema-version`

Returns the currently configured schema version.

#### Response

```
1.0.0
```

---

## Export with Validation

### Export and Validate Workflow

**POST** `/export/validate`

Exports a workflow and validates the output against the schema.

#### Request

```json
{
  "format": "serverless-workflow",
  "workflow": {
    "id": "test-workflow",
    "name": "Test Workflow",
    "description": "A test workflow",
    "version": "1.0.0",
    "nodes": [
      {
        "id": "start-1",
        "type": "start",
        "name": "Start",
        "position": {"x": 100, "y": 100}
      },
      {
        "id": "task-1",
        "type": "task",
        "name": "Process Task",
        "position": {"x": 300, "y": 100},
        "config": {
          "function": "processFunction"
        }
      },
      {
        "id": "end-1",
        "type": "end",
        "name": "End",
        "position": {"x": 500, "y": 100}
      }
    ],
    "edges": [
      {
        "id": "edge-1",
        "sourceNodeId": "start-1",
        "targetNodeId": "task-1"
      },
      {
        "id": "edge-2",
        "sourceNodeId": "task-1",
        "targetNodeId": "end-1"
      }
    ],
    "startNodeId": "start-1"
  }
}
```

#### Response - Valid

```json
{
  "format": "serverless-workflow",
  "content": "id: test-workflow\nname: Test Workflow\nversion: \"1.0.0\"\nspecVersion: \"1.0.0\"\nstart: Start\nstates:\n- name: Start\n  type: operation\n  actions: []\n  transition: Process Task\n- name: Process Task\n  type: operation\n  actions:\n  - name: execute\n    functionRef: processFunction\n  transition: End\n- name: End\n  type: end\n",
  "contentType": "application/yaml",
  "warnings": [],
  "validation": {
    "valid": true,
    "format": "serverless-workflow",
    "schemaVersion": "1.0.0",
    "issues": []
  }
}
```

#### Response - Invalid

```json
{
  "format": "serverless-workflow",
  "content": "...",
  "contentType": "application/yaml",
  "warnings": [],
  "validation": {
    "valid": false,
    "format": "serverless-workflow",
    "schemaVersion": "1.0.0",
    "issues": [
      {
        "path": "$.states[0].actions[0]",
        "message": "actions[0].name: is missing but it is required",
        "severity": "ERROR"
      }
    ]
  }
}
```

---

## Common Validation Errors

### Missing Required Fields

```json
{
  "valid": false,
  "issues": [
    {
      "path": "$.id",
      "message": "$.id: is missing but it is required",
      "severity": "ERROR"
    },
    {
      "path": "$.states",
      "message": "$.states: is missing but it is required",
      "severity": "ERROR"
    }
  ]
}
```

### Invalid State Type

```json
{
  "valid": false,
  "issues": [
    {
      "path": "$.states[0].type",
      "message": "$.states[0].type: does not have a value in the enumeration [event, operation, switch, sleep, parallel, foreach, callback, end, inject]",
      "severity": "ERROR"
    }
  ]
}
```

### Missing State Required Fields

```json
{
  "valid": false,
  "issues": [
    {
      "path": "$.states[0].onEvents",
      "message": "Event state requires 'onEvents' property",
      "severity": "ERROR"
    }
  ]
}
```

### Invalid Version Format

```json
{
  "valid": false,
  "issues": [
    {
      "path": "$.version",
      "message": "$.version: does not match the regex pattern ^[0-9]+\\.[0-9]+\\.[0-9]+.*$",
      "severity": "ERROR"
    }
  ]
}
```

---

## Schema Structure

The validation schema covers the following Serverless Workflow constructs:

### Required Top-Level Fields
- `id` - Workflow identifier
- `name` - Workflow name
- `version` - Semantic version (e.g., "1.0.0")
- `start` - Starting state name
- `states` - Array of workflow states

### State Types
- `event` - Wait for event(s)
- `operation` - Execute one or more actions
- `switch` - Conditional branching
- `sleep` - Wait for duration
- `parallel` - Execute branches in parallel
- `foreach` - Iterate over collection
- `callback` - Async callback pattern
- `end` - Terminal state

### Supported Definitions
- `functions` - Function definitions
- `events` - Event definitions
- `retries` - Retry policies
- `timeouts` - Timeout configurations
- `errors` - Error handlers
- `constants` - Workflow constants
- `secrets` - Required secrets

---

## Configuration

### Schema Version

The schema version can be configured in `application.properties`:

```properties
workflow.schema.version=1.0.0
```

### Custom Schema Location

The schema is loaded from classpath: `schemas/serverless-workflow-schema.json`

To upgrade the schema version, replace this file with the new schema.

---

## Java Service Usage

### Validate DSL Content

```java
@Autowired
private DslValidatorService validatorService;

public void validateWorkflow(String dslJson) {
    DslValidationResult result = validatorService.validate(dslJson, "serverless-workflow");
    
    if (result.valid()) {
        System.out.println("Validation passed!");
    } else {
        for (DslValidationIssue issue : result.issues()) {
            System.out.println(issue.severity() + ": " + issue.path() + " - " + issue.message());
        }
    }
}
```

### Export with Validation

```java
@Autowired
private ExportService exportService;

public void exportAndValidate(ExportRequestDto request) {
    ExportResponseWithValidationDto result = exportService.exportWithValidation(request);
    
    if (result.validation().valid()) {
        System.out.println("Export valid: " + result.content());
    } else {
        System.out.println("Export has validation errors");
    }
}
```

---

## Error Response Format

All validation errors follow this structure:

```json
{
  "valid": false,
  "format": "serverless-workflow",
  "schemaVersion": "1.0.0",
  "issues": [
    {
      "path": "$.states[0].name",
      "message": "Detailed error message",
      "severity": "ERROR"
    }
  ]
}
```

### Severity Levels
- `ERROR` - Critical issue that prevents workflow execution
- `WARNING` - Non-critical issue that may cause problems
- `INFO` - Informational message

### Path Format
Paths use JSON Pointer notation (e.g., `$.states[0].actions[0].name`).
