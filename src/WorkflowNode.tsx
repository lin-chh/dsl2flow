import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { WorkflowNodeData } from './types';

interface WorkflowNodeComponentProps {
  data: WorkflowNodeData;
  selected?: boolean;
}

const WorkflowNodeComponent = ({ data, selected }: WorkflowNodeComponentProps) => {
  const { label, state, isStart, isEnd } = data;
  const color = state.metadata?.color || '#3b82f6';
  const width = state.metadata?.width || 180;
  const height = state.metadata?.height || 80;

  return (
    <div
      className={`workflow-node ${selected ? 'selected' : ''}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        backgroundColor: color,
        borderRadius: '8px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontSize: '14px',
        fontWeight: '600',
        boxShadow: selected
          ? '0 0 0 3px rgba(59, 130, 246, 0.5), 0 4px 6px rgba(0, 0, 0, 0.1)'
          : '0 4px 6px rgba(0, 0, 0, 0.1)',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s ease',
        position: 'relative',
      }}
    >
      {/* Start indicator */}
      {isStart && (
        <div
          style={{
            position: 'absolute',
            top: '-8px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#f59e0b',
            color: 'white',
            fontSize: '10px',
            padding: '2px 8px',
            borderRadius: '4px',
            fontWeight: 'bold',
          }}
        >
          START
        </div>
      )}

      {/* End indicator */}
      {isEnd && (
        <div
          style={{
            position: 'absolute',
            top: '-8px',
            right: '-4px',
            backgroundColor: '#10b981',
            color: 'white',
            fontSize: '10px',
            padding: '2px 8px',
            borderRadius: '4px',
            fontWeight: 'bold',
          }}
        >
          END
        </div>
      )}

      {/* Target handle */}
      {!isStart && (
        <Handle
          type="target"
          position={Position.Left}
          style={{
            width: '12px',
            height: '12px',
            background: 'white',
            border: `2px solid ${color}`,
          }}
        />
      )}

      <div style={{ textAlign: 'center', padding: '8px' }}>
        <div style={{ fontSize: '12px', opacity: 0.8, marginBottom: '4px' }}>
          {state.type}
        </div>
        <div style={{ wordBreak: 'break-word', maxWidth: `${width - 16}px` }}>
          {label}
        </div>
      </div>

      {/* Source handle */}
      {!isEnd && (
        <Handle
          type="source"
          position={Position.Right}
          style={{
            width: '12px',
            height: '12px',
            background: 'white',
            border: `2px solid ${color}`,
          }}
        />
      )}
    </div>
  );
};

export default memo(WorkflowNodeComponent);
