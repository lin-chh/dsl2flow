import { useCallback } from 'react';
import { toPng, toSvg } from 'html-to-image';
import { WorkflowNode, WorkflowEdge } from '../types';

export function useExport() {
  const exportAsPng = useCallback(async (element: HTMLElement | null, filename: string = 'workflow') => {
    if (!element) return;
    try {
      const dataUrl = await toPng(element, {
        backgroundColor: '#f3f4f6',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Failed to export PNG:', error);
    }
  }, []);

  const exportAsSvg = useCallback(async (element: HTMLElement | null, filename: string = 'workflow') => {
    if (!element) return;
    try {
      const dataUrl = await toSvg(element, {
        backgroundColor: '#f3f4f6',
      });
      const link = document.createElement('a');
      link.download = `${filename}.svg`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Failed to export SVG:', error);
    }
  }, []);

  const exportAsMermaid = useCallback((nodes: WorkflowNode[], edges: WorkflowEdge[], filename: string = 'workflow') => {
    let mermaid = 'flowchart LR\n';

    // Add nodes
    nodes.forEach((node) => {
      const sanitizedId = node.id.replace(/[^a-zA-Z0-9]/g, '_');
      const label = node.data.label || node.id;
      const isEnd = node.data.isEnd;
      const isStart = node.data.isStart;

      let nodeDef = `    ${sanitizedId}["${label}"]`;
      if (isStart) {
        nodeDef += ':::start';
      } else if (isEnd) {
        nodeDef += ':::end';
      } else {
        nodeDef += ':::default';
      }
      mermaid += nodeDef + '\n';
    });

    // Add edges
    edges.forEach((edge) => {
      const sourceId = edge.source.replace(/[^a-zA-Z0-9]/g, '_');
      const targetId = edge.target.replace(/[^a-zA-Z0-9]/g, '_');
      mermaid += `    ${sourceId} --> ${targetId}\n`;
    });

    // Add styles
    mermaid += '\n    classDef start fill:#f59e0b,stroke:#d97706,color:#fff\n';
    mermaid += '    classDef end fill:#10b981,stroke:#059669,color:#fff\n';
    mermaid += '    classDef default fill:#3b82f6,stroke:#2563eb,color:#fff\n';

    // Download
    const blob = new Blob([mermaid], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${filename}.mmd`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  return { exportAsPng, exportAsSvg, exportAsMermaid };
}
