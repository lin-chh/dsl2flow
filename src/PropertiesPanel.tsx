import { useState } from 'react';
import { WorkflowNode, Action, WorkflowFunction, Transition, OperationState } from './types';
import './styles.css';

interface PropertiesPanelProps {
  selectedNode: WorkflowNode | null;
  onUpdateNode: (nodeId: string, updates: Record<string, unknown>) => void;
  onClose: () => void;
  availableFunctions?: WorkflowFunction[];
}

// Type guard to check if state is an operation state
const isOperationState = (state: WorkflowNode['data']['state']): state is OperationState => {
  return state.type === 'operation' || 'actions' in state;
};

function PropertiesPanel({ selectedNode, onUpdateNode, onClose, availableFunctions = [] }: PropertiesPanelProps) {
  const [editingActionIndex, setEditingActionIndex] = useState<number | null>(null);
  const [showAddAction, setShowAddAction] = useState(false);

  if (!selectedNode) {
    return (
      <div className="properties-panel empty">
        <div className="panel-header">
          <h3>Properties</h3>
        </div>
        <div className="panel-content">
          <p className="empty-message">Click on a node to view and edit its properties</p>
        </div>
      </div>
    );
  }

  const { state, isStart, isEnd } = selectedNode.data;

  // Get actions if this is an operation state
  const actions = isOperationState(state) ? state.actions : undefined;

  const handleChange = (field: string, value: unknown) => {
    onUpdateNode(selectedNode.id, { [field]: value });
  };

  const handleMetadataChange = (field: string, value: unknown) => {
    const newMetadata = { ...state.metadata, [field]: value };
    handleChange('metadata', newMetadata);
  };

  const handleAddAction = (functionRefName: string) => {
    const newAction: Action = {
      functionRef: {
        refName: functionRefName,
        arguments: {},
      },
    };
    const newActions = [...(actions || []), newAction];
    handleChange('actions', newActions);
    setShowAddAction(false);
  };

  const handleUpdateAction = (index: number, updates: Partial<Action>) => {
    if (!actions) return;
    const newActions = [...actions];
    newActions[index] = { ...newActions[index], ...updates };
    handleChange('actions', newActions);
  };

  const handleDeleteAction = (index: number) => {
    if (!actions) return;
    const newActions = [...actions];
    newActions.splice(index, 1);
    handleChange('actions', newActions);
    setEditingActionIndex(null);
  };

  // Helper to get transition display value
  const getTransitionDisplay = (transition: string | Transition | undefined): string => {
    if (!transition) return '';
    if (typeof transition === 'string') return transition;
    return transition.nextState;
  };

  return (
    <div className="properties-panel">
      <div className="panel-header">
        <h3>Properties</h3>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="panel-content">
        <div className="property-section">
          <h4>Basic Information</h4>

          <div className="property-field">
            <label>Name</label>
            <input
              type="text"
              value={state.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="nodrag"
            />
          </div>

          <div className="property-field">
            <label>Type</label>
            <select
              value={state.type}
              onChange={(e) => handleChange('type', e.target.value)}
              className="nodrag"
            >
              <option value="operation">operation</option>
              <option value="event">event</option>
              <option value="switch">switch</option>
              <option value="sleep">sleep</option>
              <option value="parallel">parallel</option>
              <option value="foreach">foreach</option>
              <option value="callback">callback</option>
              <option value="inject">inject</option>
            </select>
          </div>

          <div className="property-field">
            <label>Status</label>
            <div className="status-badges">
              {isStart && <span className="badge badge-start">Start State</span>}
              {isEnd && <span className="badge badge-end">End State</span>}
              {!isStart && !isEnd && <span className="badge badge-normal">Intermediate</span>}
            </div>
          </div>
        </div>

        <div className="property-section">
          <h4>Appearance</h4>

          <div className="property-field">
            <label>Color</label>
            <div className="color-picker-wrapper">
              <input
                type="color"
                value={state.metadata?.color || '#3b82f6'}
                onChange={(e) => handleMetadataChange('color', e.target.value)}
                className="nodrag"
              />
              <span>{state.metadata?.color || '#3b82f6'}</span>
            </div>
          </div>

          <div className="property-row">
            <div className="property-field half">
              <label>Width</label>
              <input
                type="number"
                value={state.metadata?.width || 180}
                onChange={(e) => handleMetadataChange('width', parseInt(e.target.value, 10))}
                min={100}
                max={400}
                className="nodrag"
              />
            </div>

            <div className="property-field half">
              <label>Height</label>
              <input
                type="number"
                value={state.metadata?.height || 80}
                onChange={(e) => handleMetadataChange('height', parseInt(e.target.value, 10))}
                min={60}
                max={200}
                className="nodrag"
              />
            </div>
          </div>
        </div>

        {isOperationState(state) && (
          <div className="property-section">
            <div className="section-header-with-action">
              <h4>Actions ({actions?.length || 0})</h4>
              <button
                className="btn-icon"
                onClick={() => setShowAddAction(true)}
                title="Add Action"
              >
                +
              </button>
            </div>

            {showAddAction && (
              <div className="action-form">
                <label>Select Function</label>
                <select
                  className="nodrag"
                  onChange={(e) => handleAddAction(e.target.value)}
                  defaultValue=""
                >
                  <option value="" disabled>Choose a function...</option>
                  {availableFunctions.map((fn) => (
                    <option key={fn.name} value={fn.name}>
                      {fn.name}
                    </option>
                  ))}
                </select>
                <div className="form-actions">
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => setShowAddAction(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {actions?.map((action, index) => (
              <div key={index} className="action-item">
                {editingActionIndex === index ? (
                  <ActionEditor
                    action={action}
                    availableFunctions={availableFunctions}
                    onSave={(updatedAction) => {
                      handleUpdateAction(index, updatedAction);
                      setEditingActionIndex(null);
                    }}
                    onCancel={() => setEditingActionIndex(null)}
                    onDelete={() => handleDeleteAction(index)}
                  />
                ) : (
                  <>
                    <div className="action-header">
                      <span>Action {index + 1}</span>
                      <button
                        className="btn-icon-sm"
                        onClick={() => setEditingActionIndex(index)}
                        title="Edit"
                      >
                        ✎
                      </button>
                    </div>
                    <div className="action-detail">
                      <label>Function Ref</label>
                      <input
                        type="text"
                        value={typeof action.functionRef === 'string' ? action.functionRef : action.functionRef?.refName || ''}
                        readOnly
                        className="nodrag readonly"
                      />
                    </div>
                    {typeof action.functionRef !== 'string' && action.functionRef?.arguments && Object.keys(action.functionRef.arguments).length > 0 && (
                      <div className="action-detail">
                        <label>Arguments</label>
                        <pre className="arguments-preview">
                          {JSON.stringify(action.functionRef.arguments, null, 2)}
                        </pre>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
            {(!actions || actions.length === 0) && !showAddAction && (
              <p className="empty-message">No actions defined. Click + to add one.</p>
            )}
          </div>
        )}

        <div className="property-section">
          <h4>Transitions</h4>
          {state.transition ? (
            <div className="transition-item">
              <label>Next State</label>
              <input
                type="text"
                value={getTransitionDisplay(state.transition)}
                readOnly
                className="nodrag readonly"
              />
            </div>
          ) : isEnd ? (
            <p className="info-message">This is an end state (no outgoing transitions)</p>
          ) : (
            <p className="empty-message">No transition defined</p>
          )}
        </div>

        <div className="property-section">
          <h4>Position</h4>
          <div className="property-row">
            <div className="property-field half">
              <label>X</label>
              <input
                type="number"
                value={Math.round(selectedNode.position.x)}
                readOnly
                className="nodrag readonly"
              />
            </div>
            <div className="property-field half">
              <label>Y</label>
              <input
                type="number"
                value={Math.round(selectedNode.position.y)}
                readOnly
                className="nodrag readonly"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Action Editor Component
interface ActionEditorProps {
  action: Action;
  availableFunctions: WorkflowFunction[];
  onSave: (action: Action) => void;
  onCancel: () => void;
  onDelete: () => void;
}

function ActionEditor({ action, availableFunctions, onSave, onCancel, onDelete }: ActionEditorProps) {
  const initialRefName = typeof action.functionRef === 'string'
    ? action.functionRef
    : action.functionRef?.refName || '';
  const initialArgs = typeof action.functionRef === 'string'
    ? {}
    : action.functionRef?.arguments || {};

  const [refName, setRefName] = useState(initialRefName);
  const [argsJson, setArgsJson] = useState(JSON.stringify(initialArgs, null, 2));
  const [argsError, setArgsError] = useState<string | null>(null);

  const selectedFunction = availableFunctions.find((f) => f.name === refName);

  const handleSave = () => {
    try {
      const parsedArgs = argsJson.trim() ? JSON.parse(argsJson) : {};
      setArgsError(null);
      onSave({
        functionRef: {
          refName,
          arguments: parsedArgs,
        },
      });
    } catch (e) {
      setArgsError('Invalid JSON format');
    }
  };

  const applyFunctionTemplate = (_fnName: string) => {
    setArgsJson('{}');
  };

  return (
    <div className="action-editor">
      <div className="form-field">
        <label>Function Reference</label>
        <select
          className="nodrag"
          value={refName}
          onChange={(e) => {
            setRefName(e.target.value);
            applyFunctionTemplate(e.target.value);
          }}
        >
          {availableFunctions.map((fn) => (
            <option key={fn.name} value={fn.name}>
              {fn.name}
            </option>
          ))}
        </select>
      </div>

      {selectedFunction && (
        <div className="function-info">
          <small>Operation: {selectedFunction.operation}</small>
        </div>
      )}

      <div className="form-field">
        <label>Arguments (JSON)</label>
        <textarea
          className="nodrag"
          value={argsJson}
          onChange={(e) => setArgsJson(e.target.value)}
          rows={6}
          placeholder="{}"
        />
        {argsError && <span className="error-text">{argsError}</span>}
      </div>

      <div className="form-actions">
        <button className="btn btn-sm btn-danger" onClick={onDelete}>
          Delete
        </button>
        <div className="form-actions-right">
          <button className="btn btn-sm btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-sm btn-primary" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

export default PropertiesPanel;
