import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";

import MaterialUpload from "../components/MaterialUpload.jsx";
import MaterialsList from "../components/MaterialsList.jsx";

export default function GroupDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const groupId = Number(id);
  const token = localStorage.getItem("token");

  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-[32px] border border-slate-200 shadow-lg p-6 md:p-8">

          <div className="flex items-center justify-between mb-8">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-blue-100 hover:text-blue-600 transition"
            >
              <FaArrowLeft className="text-lg" />
            </button>

            <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
              Study Group Details
            </h1>

            <div className="w-11" />
          </div>

          {token && (
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 md:p-6 mb-6 transition hover:shadow-md">
              <h2 className="text-2xl font-bold text-slate-900 mb-5">
                Upload Study Material
              </h2>

              <MaterialUpload
                groupId={groupId}
                token={token}
                onUploaded={() => setRefreshKey((prev) => prev + 1)}
              />
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 md:p-6 transition hover:shadow-md">
            <MaterialsList groupId={groupId} refreshKey={refreshKey} />
          </div>

          <div className="mt-8">
            <Link
              to="/groups"
              className="inline-flex items-center text-blue-600 font-medium hover:text-blue-700 transition"
            >
              Back to Browse Groups
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}