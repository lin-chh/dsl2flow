# Workflow Persistence API - Sample Payloads

This document provides sample API payloads for the Workflow Persistence and Export APIs.

## Base URL

All endpoints are prefixed with: `/api/v1`

---

## Flow Management APIs

### 1. Create a New Flow

**POST** `/flows`

#### Request
```json
{
  "name": "Order Processing Workflow",
  "description": "Processes customer orders from receipt to fulfillment",
  "version": "1.0.0",
  "startNodeId": "webhook-trigger",
  "nodes": [
    {
      "id": "webhook-trigger",
      "type": "trigger:webhook",
      "position": { "x": 100, "y": 200 },
      "data": {
        "label": "Receive Order",
        "path": "/orders",
        "method": "POST"
      }
    },
    {
      "id": "validate-order",
      "type": "action:transform",
      "position": { "x": 300, "y": 200 },
      "data": {
        "label": "Validate Order",
        "language": "jsonata",
        "expression": "$exists(orderId) and $exists(customerId)"
      }
    },
    {
      "id": "check-inventory",
      "type": "action:database",
      "position": { "x": 500, "y": 200 },
      "data": {
        "label": "Check Inventory",
        "connection": "inventory-db",
        "operation": "query"
      }
    },
    {
      "id": "end-success",
      "type": "end:success",
      "position": { "x": 700, "y": 200 },
      "data": {
        "label": "Order Complete",
        "status": "success"
      }
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "source": "webhook-trigger",
      "target": "validate-order",
      "type": "default"
    },
    {
      "id": "edge-2",
      "source": "validate-order",
      "target": "check-inventory",
      "type": "default"
    },
    {
      "id": "edge-3",
      "source": "check-inventory",
      "target": "end-success",
      "type": "default"
    }
  ]
}
```

#### Response (201 Created)
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Order Processing Workflow",
  "description": "Processes customer orders from receipt to fulfillment",
  "version": "1.0.0",
  "nodes": [...],
  "edges": [...],
  "startNodeId": "webhook-trigger",
  "createdAt": "2024-04-04T10:00:00Z",
  "updatedAt": "2024-04-04T10:00:00Z"
}
```

---

### 2. Get a Flow by ID

**GET** `/flows/{id}`

#### Response (200 OK)
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Order Processing Workflow",
  "description": "Processes customer orders from receipt to fulfillment",
  "version": "1.0.0",
  "nodes": [...],
  "edges": [...],
  "startNodeId": "webhook-trigger",
  "createdAt": "2024-04-04T10:00:00Z",
  "updatedAt": "2024-04-04T11:30:00Z"
}
```

---

### 3. Get Flow Details (with JSON models)

**GET** `/flows/{id}/detail`

#### Response (200 OK)
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Order Processing Workflow",
  "description": "Processes customer orders from receipt to fulfillment",
  "version": "1.0.0",
  "startNodeId": "webhook-trigger",
  "createdAt": "2024-04-04T10:00:00Z",
  "updatedAt": "2024-04-04T11:30:00Z",
  "editorModelJson": "{\"nodes\":[{\"id\":\"webhook-trigger\",...}],\"edges\":[...]}",
  "canonicalModelJson": "{\"id\":\"order-processing\",\"steps\":[{...}],\"links\":[{...}]}",
  "exportedDslJson": "{\"id\":\"order-processing\",\"states\":[{...}]}",
  "dslFormat": "serverless-workflow"
}
```

---

### 4. Update a Flow

**PUT** `/flows/{id}`

#### Request
```json
{
  "name": "Order Processing Workflow v2",
  "description": "Updated workflow with payment processing",
  "version": "2.0.0",
  "nodes": [
    {
      "id": "webhook-trigger",
      "type": "trigger:webhook",
      "position": { "x": 100, "y": 200 },
      "data": {
        "label": "Receive Order",
        "path": "/orders",
        "method": "POST"
      }
    },
    {
      "id": "process-payment",
      "type": "action:http",
      "position": { "x": 500, "y": 100 },
      "data": {
        "label": "Process Payment",
        "url": "https://api.payment.com/charge",
        "method": "POST"
      }
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "source": "webhook-trigger",
      "target": "process-payment",
      "type": "default"
    }
  ]
}
```

#### Response (200 OK)
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Order Processing Workflow v2",
  "description": "Updated workflow with payment processing",
  "version": "2.0.0",
  "nodes": [...],
  "edges": [...],
  "startNodeId": "webhook-trigger",
  "createdAt": "2024-04-04T10:00:00Z",
  "updatedAt": "2024-04-04T12:00:00Z"
}
```

---

### 5. Delete a Flow

**DELETE** `/flows/{id}`

#### Response (204 No Content)
(No body)

---

### 6. Clone a Flow

**POST** `/flows/{id}/clone`

#### Response (200 OK)
```json
{
  "id": "b2c3d4e5-f6a7-8901-bcde-f23456789012",
  "name": "Order Processing Workflow (Copy)",
  "description": "Updated workflow with payment processing",
  "version": "2.0.0",
  "nodes": [...],
  "edges": [...],
  "startNodeId": "webhook-trigger",
  "createdAt": "2024-04-04T12:30:00Z",
  "updatedAt": "2024-04-04T12:30:00Z"
}
```

---

## Version History APIs

### 7. Get Version History

**GET** `/flows/{id}/versions`

#### Response (200 OK)
```json
{
  "flowId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "flowName": "Order Processing Workflow",
  "currentVersion": "2.0.0",
  "totalVersions": 3,
  "versions": [
    {
      "versionId": "v1-uuid",
      "flowId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "versionNumber": "2.0.0",
      "createdAt": "2024-04-04T12:00:00Z",
      "changeDescription": "Updated to version 2.0.0",
      "hasDslExport": true
    },
    {
      "versionId": "v2-uuid",
      "flowId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "versionNumber": "1.0.0",
      "createdAt": "2024-04-04T10:00:00Z",
      "changeDescription": "Initial version",
      "hasDslExport": false
    }
  ]
}
```

---

### 8. Get Specific Version

**GET** `/flows/{id}/versions/{versionId}`

#### Response (200 OK)
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Order Processing Workflow",
  "description": "Processes customer orders from receipt to fulfillment",
  "version": "1.0.0",
  "startNodeId": "webhook-trigger",
  "createdAt": "2024-04-04T10:00:00Z",
  "updatedAt": "2024-04-04T10:00:00Z",
  "editorModelJson": "{...}",
  "canonicalModelJson": "{...}",
  "exportedDslJson": null,
  "dslFormat": null
}
```

---

## Validation APIs

### 9. Validate a Stored Flow

**POST** `/flows/{id}/validate`

#### Request
```json
{}
```

#### Response (200 OK)
```json
{
  "valid": true,
  "flowId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "version": "2.0.0",
  "errors": [],
  "warnings": [
    {
      "code": "MISSING_DESCRIPTION",
      "message": "Node 'process-payment' lacks a description",
      "nodeId": "process-payment",
      "path": "nodes[1].data",
      "suggestion": "Add a description to improve documentation"
    }
  ]
}
```

---

### 10. Validate Workflow Content (Without Saving)

**POST** `/flows/validate`

#### Request
```json
{
  "editorModelJson": "{\"nodes\":[{\"id\":\"test\",\"type\":\"trigger:webhook\"}],\"edges\":[]}",
  "canonicalModelJson": "{\"id\":\"test-flow\",\"steps\":[{\"id\":\"test\",\"type\":\"trigger:webhook\"}]}"
}
```

#### Response (200 OK) - Validation Errors
```json
{
  "valid": false,
  "flowId": null,
  "version": null,
  "errors": [
    {
      "code": "INVALID_JSON",
      "message": "Editor model is not valid JSON: Unexpected character at position 15",
      "nodeId": null,
      "path": null,
      "severity": "error"
    }
  ],
  "warnings": []
}
```

---

## Export APIs

### 11. Export Flow to DSL

**POST** `/flows/{id}/export`

#### Request
```json
{
  "format": "serverless-workflow",
  "version": null,
  "options": {
    "includeMetadata": true,
    "prettyPrint": true
  }
}
```

#### Response (200 OK)
```json
{
  "flowId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "flowName": "Order Processing Workflow",
  "version": "2.0.0",
  "format": "serverless-workflow",
  "contentType": "application/json",
  "content": "{\n  \"id\": \"order-processing-workflow\",\n  \"name\": \"Order Processing Workflow\",\n  \"version\": \"2.0.0\",\n  \"states\": [...]\n}",
  "filename": "order-processing-workflow.json",
  "warnings": [
    {
      "code": "UNSUPPORTED_NODE_TYPE",
      "message": "Node type 'custom:action' not fully supported in serverless-workflow format",
      "nodeId": "custom-node-1",
      "suggestion": "Use standard action types for better compatibility"
    }
  ]
}
```

---

### 12. Export and Download as File

**POST** `/flows/{id}/export/download`

#### Request
```json
{
  "format": "serverless-workflow"
}
```

#### Response (200 OK)
```
Content-Type: application/json
Content-Disposition: attachment; filename="order-processing-workflow.json"

{
  "id": "order-processing-workflow",
  "name": "Order Processing Workflow",
  "version": "2.0.0",
  "states": [
    {
      "name": "Receive Order",
      "type": "event",
      "onEvents": [...]
    },
    {
      "name": "Validate Order",
      "type": "operation",
      "actions": [...]
    }
  ],
  "functions": [...],
  "events": [...]
}
```

---

## Example Serverless Workflow DSL Output

The exported DSL JSON for a typical workflow looks like this:

```json
{
  "id": "order-processing-v1",
  "name": "Order Processing Workflow",
  "version": "1.0.0",
  "description": "Processes customer orders with validation",
  "start": "Receive Order",
  "states": [
    {
      "name": "Receive Order",
      "type": "event",
      "onEvents": [
        {
          "eventRefs": ["WebhookEvent"],
          "actions": []
        }
      ],
      "transition": "Validate Order"
    },
    {
      "name": "Validate Order",
      "type": "operation",
      "actions": [
        {
          "name": "Validate Order",
          "functionRef": {
            "refName": "transform",
            "arguments": {
              "language": "jsonata",
              "expression": "$exists(orderId)"
            }
          }
        }
      ],
      "transition": "Check Inventory"
    },
    {
      "name": "Check Inventory",
      "type": "operation",
      "actions": [
        {
          "name": "Check Inventory",
          "functionRef": {
            "refName": "db-check-inventory",
            "arguments": {
              "connection": "inventory-db",
              "operation": "query"
            }
          }
        }
      ],
      "end": true
    }
  ],
  "functions": [
    {
      "name": "transform",
      "operation": "system.transform",
      "type": "expression"
    },
    {
      "name": "db-check-inventory",
      "operation": "database.query",
      "type": "custom"
    }
  ],
  "events": [
    {
      "name": "WebhookEvent",
      "type": "webhook",
      "source": "/orders"
    }
  ]
}
```

---

## Error Responses

### 404 Not Found
```json
{
  "error": "Flow not found",
  "id": "invalid-id",
  "timestamp": "2024-04-04T10:00:00Z"
}
```

### 400 Bad Request
```json
{
  "error": "Invalid request",
  "message": "Missing required field: name",
  "timestamp": "2024-04-04T10:00:00Z"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "message": "Failed to serialize editor model",
  "timestamp": "2024-04-04T10:00:00Z"
}
```

---

## Supported Export Formats

| Format | Content-Type | Extension | Description |
|--------|-------------|-----------|-------------|
| `serverless-workflow` | application/json | .json | CNCF Serverless Workflow DSL |
| `bpmn` | application/xml | .bpmn | BPMN 2.0 XML format |
| `yaml` | application/x-yaml | .yaml | YAML representation |
| `json` | application/json | .json | Generic JSON export |
