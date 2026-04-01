import { useState, useEffect, useRef } from 'react';

interface AddNodeModalProps {
  position: { x: number; y: number };
  onAdd: (name: string, type: string) => void;
  onClose: () => void;
}

const stateTypes = [
  { value: 'operation', label: 'Operation' },
  { value: 'event', label: 'Event' },
  { value: 'switch', label: 'Switch' },
  { value: 'sleep', label: 'Sleep' },
  { value: 'parallel', label: 'Parallel' },
  { value: 'foreach', label: 'Foreach' },
  { value: 'callback', label: 'Callback' },
  { value: 'signoff', label: 'Signoff' },
];

function AddNodeModal({ onAdd, onClose }: AddNodeModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState('operation');
  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(name.trim(), type);
  };

  return (
    <div className="modal-overlay">
      <div ref={modalRef} className="modal-content">
        <div className="modal-header">
          <h3>Add New State</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-field">
              <label htmlFor="state-name">State Name</label>
              <input
                ref={inputRef}
                id="state-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter state name (optional)"
                autoComplete="off"
              />
              <small>Leave empty for auto-generated name</small>
            </div>
            <div className="form-field">
              <label htmlFor="state-type">State Type</label>
              <select
                id="state-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {stateTypes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add State
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddNodeModal;
