import { useState } from 'react';
import { Gesture } from '../types/gesture';
import { Plus, Edit2, Trash2, X, Save } from 'lucide-react';

interface GestureManagerProps {
  gestures: Gesture[];
  onAdd: (binaryCode: string, phrase: string) => Promise<void>;
  onUpdate: (id: string, phrase: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function GestureManager({ gestures, onAdd, onUpdate, onDelete }: GestureManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newBinary, setNewBinary] = useState('');
  const [newPhrase, setNewPhrase] = useState('');
  const [editPhrase, setEditPhrase] = useState('');
  const [error, setError] = useState('');

  const handleAdd = async () => {
    setError('');
    if (!/^[01]{5}$/.test(newBinary)) {
      setError('Binary code must be exactly 5 digits (0 or 1)');
      return;
    }
    if (!newPhrase.trim()) {
      setError('Phrase cannot be empty');
      return;
    }

    try {
      await onAdd(newBinary, newPhrase);
      setNewBinary('');
      setNewPhrase('');
      setShowAddForm(false);
    } catch (err: any) {
      if (err.code === '23505') {
        setError('This binary code already exists');
      } else {
        setError('Failed to add gesture');
      }
    }
  };

  const handleEdit = async (id: string) => {
    if (!editPhrase.trim()) return;

    try {
      await onUpdate(id, editPhrase);
      setEditingId(null);
      setEditPhrase('');
    } catch {
      setError('Failed to update gesture');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this gesture?')) {
      try {
        await onDelete(id);
      } catch {
        setError('Failed to delete gesture');
      }
    }
  };

  const startEdit = (gesture: Gesture) => {
    setEditingId(gesture.id);
    setEditPhrase(gesture.phrase);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditPhrase('');
  };

  return (
    <div className="w-full max-w-3xl mx-auto bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gesture Dictionary</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          {showAddForm ? <X size={18} /> : <Plus size={18} />}
          {showAddForm ? 'Cancel' : 'Add Gesture'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {showAddForm && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg border-2 border-blue-200">
          <h3 className="text-lg font-semibold mb-3">Add New Gesture</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Binary Code (5 digits)
              </label>
              <input
                type="text"
                value={newBinary}
                onChange={(e) => setNewBinary(e.target.value)}
                placeholder="e.g., 10101"
                maxLength={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phrase
              </label>
              <input
                type="text"
                value={newPhrase}
                onChange={(e) => setNewPhrase(e.target.value)}
                placeholder="e.g., Hello, how are you?"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={handleAdd}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
            >
              Add Gesture
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {gestures.map((gesture) => (
          <div
            key={gesture.id}
            className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
          >
            <div className="flex items-center gap-4 flex-1">
              <span className="font-mono text-lg font-bold text-blue-600 min-w-[80px]">
                {gesture.binary_code}
              </span>
              {editingId === gesture.id ? (
                <input
                  type="text"
                  value={editPhrase}
                  onChange={(e) => setEditPhrase(e.target.value)}
                  className="flex-1 px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              ) : (
                <span className="text-gray-800 flex-1">{gesture.phrase}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {editingId === gesture.id ? (
                <>
                  <button
                    onClick={() => handleEdit(gesture.id)}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="Save"
                  >
                    <Save size={18} />
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                    title="Cancel"
                  >
                    <X size={18} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => startEdit(gesture)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(gesture.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {gestures.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No gestures added yet. Click "Add Gesture" to create your first one.
        </div>
      )}
    </div>
  );
}
