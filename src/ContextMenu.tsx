import { useEffect, useRef } from 'react';
import { WorkflowNode } from './types';

interface ContextMenuProps {
  x: number;
  y: number;
  node: WorkflowNode | null;
  onAction: (action: string) => void;
  onClose: () => void;
}

function ContextMenu({ x, y, node, onAction, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Adjust position to keep menu in viewport
  const adjustedX = Math.min(x, window.innerWidth - 200);
  const adjustedY = Math.min(y, window.innerHeight - 250);

  const menuItems = node
    ? [
        { id: 'add-before', label: 'Insert State Before', icon: '←' },
        { id: 'add-after', label: 'Insert State After', icon: '→' },
        { id: 'separator1', label: '', icon: '' },
        { id: 'duplicate', label: 'Duplicate State', icon: '📋' },
        { id: 'properties', label: 'Properties', icon: '⚙️' },
        { id: 'separator2', label: '', icon: '' },
        { id: 'delete', label: 'Delete State', icon: '🗑️', danger: true },
      ]
    : [
        { id: 'add-node', label: 'Add New State', icon: '+' },
      ];

  return (
    <div
      ref={menuRef}
      className="context-menu"
      style={{
        position: 'fixed',
        left: adjustedX,
        top: adjustedY,
        zIndex: 1000,
      }}
    >
      {node && (
        <div className="context-menu-header">
          <span className="node-name">{node.data.label}</span>
        </div>
      )}
      <div className="context-menu-items">
        {menuItems.map((item) =>
          item.id.includes('separator') ? (
            <div key={item.id} className="context-menu-separator" />
          ) : (
            <button
              key={item.id}
              className={`context-menu-item ${item.danger ? 'danger' : ''}`}
              onClick={() => onAction(item.id)}
            >
              <span className="context-menu-icon">{item.icon}</span>
              <span className="context-menu-label">{item.label}</span>
            </button>
          )
        )}
      </div>
    </div>
  );
}

export default ContextMenu;
