/**
 * DSL export types
 */

export type DSLFormat = 'serverless-workflow' | 'bpmn' | 'json';

export interface DSLExportRequest {
  format: DSLFormat;
  version?: string;
  options?: Record<string, unknown>;
}

export interface DSLExportResponse {
  format: DSLFormat;
  content: string;
  contentType: 'application/json' | 'application/yaml' | 'application/xml';
  warnings?: ExportWarning[];
}

export interface ExportWarning {
  message: string;
  nodeId?: string;
  code: string;
}

export interface DSLGenerationOptions {
  format: DSLFormat;
  version: string;
  includeMetadata: boolean;
  prettyPrint: boolean;
  customOptions?: Record<string, unknown>;
}

/**
 * Supported DSL formats metadata
 */
export const SUPPORTED_DSL_FORMATS: Record<DSLFormat, {
  name: string;
  contentType: string;
  fileExtension: string;
  description: string;
}> = {
  'serverless-workflow': {
    name: 'Serverless Workflow',
    contentType: 'application/yaml',
    fileExtension: 'yaml',
    description: 'CNCF Serverless Workflow Specification',
  },
  'bpmn': {
    name: 'BPMN 2.0',
    contentType: 'application/xml',
    fileExtension: 'bpmn',
    description: 'Business Process Model and Notation',
  },
  'json': {
    name: 'JSON',
    contentType: 'application/json',
    fileExtension: 'json',
    description: 'Raw JSON export',
  },
};
