import { useEffect, useState } from "react";

export default function MaterialsList({ groupId, refreshKey }) {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);

  const API_BASE = "https://localhost:7242";

  const loadMaterials = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_BASE}/api/materials/group/${groupId}`);
      const data = await response.json();

      if (!response.ok) {
        console.error("Failed to load materials:", data);
        setMaterials([]);
        return;
      }

      setMaterials(data);
    } catch (error) {
      console.error("Error loading materials:", error);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (groupId) {
      loadMaterials();
    }
  }, [groupId, refreshKey]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900">
          Group Materials
        </h2>
        <p className="text-slate-500 mt-1">
          Shared files and resources for this study group.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-slate-500">Loading materials...</p>
        </div>
      ) : materials.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center">
          <p className="text-slate-500">No materials uploaded yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm">
          {materials.map((material) => (
            <div
              key={material.id}
              className="flex items-center justify-between p-5 hover:bg-slate-50 transition"
            >
              <div>
                <h4 className="font-bold text-slate-800">
                  {material.title}
                </h4>

                <p className="text-xs text-slate-500">
                  {material.originalFileName || "Uploaded file"}
                </p>
              </div>

              <a
                href={material.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                Open / Download
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}