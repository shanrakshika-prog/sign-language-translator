import { useRef, useState } from "react";
import { Gesture } from "../types/gesture";
import { Plus, Edit2, Trash2, X, Save, Upload, Download } from "lucide-react";

interface GestureManagerProps {
  gestures: Gesture[];
  onAdd: (binaryCode: string, phrase: string) => Promise<void>;
  onUpdate: (id: string, phrase: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function GestureManager({
  gestures,
  onAdd,
  onUpdate,
  onDelete,
}: GestureManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newBinary, setNewBinary] = useState("");
  const [newPhrase, setNewPhrase] = useState("");
  const [editPhrase, setEditPhrase] = useState("");
  const [error, setError] = useState("");
  const [importSummary, setImportSummary] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAdd = async () => {
    setError("");
    if (!/^[01]{5}$/.test(newBinary)) {
      setError("Binary code must be exactly 5 digits (0 or 1)");
      return;
    }
    if (!newPhrase.trim()) {
      setError("Phrase cannot be empty");
      return;
    }

    try {
      await onAdd(newBinary, newPhrase);
      setNewBinary("");
      setNewPhrase("");
      setShowAddForm(false);
    } catch (err: any) {
      if (err.code === "23505") {
        setError("This binary code already exists");
      } else {
        setError("Failed to add gesture");
      }
    }
  };

  const handleEdit = async (id: string) => {
    if (!editPhrase.trim()) return;

    try {
      await onUpdate(id, editPhrase);
      setEditingId(null);
      setEditPhrase("");
    } catch {
      setError("Failed to update gesture");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this gesture?")) {
      try {
        await onDelete(id);
      } catch {
        setError("Failed to delete gesture");
      }
    }
  };

  const startEdit = (gesture: Gesture) => {
    setEditingId(gesture.id);
    setEditPhrase(gesture.phrase);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditPhrase("");
  };

  // --- CSV import/export: lets a user maintain their gesture dictionary in Excel/Sheets ---

  const parseCsv = (
    text: string,
  ): { binary_code: string; phrase: string }[] => {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length === 0) return [];

    // Skip a header row if present (e.g. "binary_code,phrase")
    const startIndex = /^binary[_ ]?code/i.test(lines[0]) ? 1 : 0;

    const rows: { binary_code: string; phrase: string }[] = [];
    for (let i = startIndex; i < lines.length; i++) {
      const [rawCode, ...rest] = lines[i].split(",");
      const binary_code = (rawCode || "").trim();
      const phrase = rest.join(",").trim().replace(/^"|"$/g, "");
      if (/^[01]{5}$/.test(binary_code) && phrase) {
        rows.push({ binary_code, phrase });
      }
    }
    return rows;
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setImportSummary("");
    setIsImporting(true);

    try {
      const text = await file.text();
      const rows = parseCsv(text);

      if (rows.length === 0) {
        setError(
          "No valid rows found. Expected columns: binary_code,phrase (e.g. 10101,Hello)",
        );
        return;
      }

      const existingCodes = new Set(gestures.map((g) => g.binary_code));
      let added = 0;
      let skipped = 0;

      for (const row of rows) {
        if (existingCodes.has(row.binary_code)) {
          skipped++;
          continue;
        }
        try {
          await onAdd(row.binary_code, row.phrase);
          existingCodes.add(row.binary_code);
          added++;
        } catch {
          skipped++;
        }
      }

      setImportSummary(
        `Imported ${added} gesture${added === 1 ? "" : "s"}${skipped ? `, skipped ${skipped} (duplicate or invalid)` : ""}.`,
      );
    } catch {
      setError("Could not read that file. Make sure it is a .csv file.");
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExport = () => {
    const header = "binary_code,phrase";
    const rows = gestures.map(
      (g) => `${g.binary_code},"${g.phrase.replace(/"/g, '""')}"`,
    );
    const csv = [header, ...rows].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gesture-dictionary.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-3xl mx-auto bg-white rounded-lg shadow-lg p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gesture Dictionary</h2>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm disabled:opacity-50"
            title="Import gestures from a CSV file (columns: binary_code, phrase)"
          >
            <Upload size={16} />
            {isImporting ? "Importing..." : "Import CSV"}
          </button>
          <button
            onClick={handleExport}
            disabled={gestures.length === 0}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm disabled:opacity-50"
            title="Export gestures as a CSV file"
          >
            <Download size={16} />
            Export CSV
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm"
          >
            {showAddForm ? <X size={18} /> : <Plus size={18} />}
            {showAddForm ? "Cancel" : "Add Gesture"}
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500 -mt-4 mb-4">
        CSV format:{" "}
        <code className="bg-gray-100 px-1 rounded">binary_code,phrase</code> —
        e.g. a row reading{" "}
        <code className="bg-gray-100 px-1 rounded">10101,Hello there</code>.
        Edit this in Excel or Google Sheets, save as CSV, then import.
      </p>

      {importSummary && (
        <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
          {importSummary}
        </div>
      )}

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
          No gestures added yet. Click "Add Gesture" or import a CSV to get
          started.
        </div>
      )}
    </div>
  );
}
