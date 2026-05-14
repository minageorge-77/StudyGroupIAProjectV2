import { useMemo, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaBookOpen,
  FaUsers,
  FaLayerGroup,
  FaUserCheck,
  FaUserTimes,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaChartBar,
} from "react-icons/fa";
import { adminApi } from "../services/studyGroupApi.js";
import { addNotification } from "../utils/notifications.js";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const placeholderGroupImage =
    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600";

  const currentUser = JSON.parse(localStorage.getItem("loggedInUser") || "null") || {
    fullName: "Admin",
    role: "admin",
    email: "",
  };

  useEffect(() => {
    if (currentUser.role !== "admin") navigate("/");
  }, [currentUser.role, navigate]);

  const [activeSection, setActiveSection] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [pendingCreators, setPendingCreators] = useState([]);
  const [pendingGroups, setPendingGroups] = useState([]);
  const [allCreators, setAllCreators] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [loadErr, setLoadErr] = useState("");

  const refresh = async () => {
    setLoadErr("");
    try {
      const [pendC, pendG, st, allC, allG] = await Promise.all([
        adminApi.pendingCreators(),
        adminApi.pendingGroups(),
        adminApi.stats(),
        adminApi.allCreators(),
        adminApi.allGroups(),
      ]);
      setPendingCreators(Array.isArray(pendC) ? pendC : []);
      setPendingGroups(Array.isArray(pendG) ? pendG : []);
      setAllCreators(Array.isArray(allC) ? allC : []);
      setAllGroups(Array.isArray(allG) ? allG : []);
      setStats(st || {});
    } catch (e) {
      setLoadErr(e.message || "Failed to load admin dashboard");
    }
  };

  useEffect(() => {
    const id = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(id);
  }, [activeSection]);

  const handleApproveCreator = async (id) => {
    const c = pendingCreators.find((x) => x.id === id) || allCreators.find((x) => x.id === id);
    try {
      await adminApi.approveCreator(id);
      const me = JSON.parse(localStorage.getItem("loggedInUser") || "null");
      addNotification({
        type: "admin",
        title: "Creator approved",
        message: `You approved group creator ${c?.fullName || id}.`,
        userEmail: me?.email || "",
        forEveryone: false,
      });
      if (c?.email) {
        addNotification({
          type: "admin",
          title: "Account approved",
          message:
            "Your group creator account was approved. You can sign in and create study groups.",
          userEmail: c.email,
          forEveryone: false,
        });
      }
      await refresh();
      alert("Creator approved successfully.");
    } catch (e) {
      alert(e.message || "Could not approve creator");
    }
  };

  const handleRejectCreator = async (id) => {
    const c = pendingCreators.find((x) => x.id === id) || allCreators.find((x) => x.id === id);
    try {
      await adminApi.rejectCreator(id);
      const me = JSON.parse(localStorage.getItem("loggedInUser") || "null");
      addNotification({
        type: "admin",
        title: "Creator rejected",
        message: `You rejected registration for ${c?.fullName || id}.`,
        userEmail: me?.email || "",
        forEveryone: false,
      });
      await refresh();
      alert("Creator rejected successfully.");
    } catch (e) {
      alert(e.message || "Could not reject creator");
    }
  };

  const handleApproveGroup = async (groupId) => {
    try {
      await adminApi.approveGroup(groupId);
      const me = JSON.parse(localStorage.getItem("loggedInUser") || "null");
      addNotification({
        type: "admin",
        title: "Study group approved",
        message: `You approved study group #${groupId}.`,
        userEmail: me?.email || "",
        forEveryone: false,
      });
      await refresh();
      alert("Group approved successfully.");
    } catch (e) {
      alert(e.message || "Could not approve group");
    }
  };

  const handleRejectGroup = async (groupId) => {
    try {
      await adminApi.rejectGroup(groupId);
      const me = JSON.parse(localStorage.getItem("loggedInUser") || "null");
      addNotification({
        type: "admin",
        title: "Study group rejected",
        message: `You rejected study group #${groupId}.`,
        userEmail: me?.email || "",
        forEveryone: false,
      });
      await refresh();
      alert("Group rejected successfully.");
    } catch (e) {
      alert(e.message || "Could not reject group");
    }
  };

  const getStatusBadgeClass = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "approved") return "bg-green-100 text-green-700";
    if (s === "rejected") return "bg-red-100 text-red-700";
    return "bg-amber-100 text-amber-700";
  };

  const getStatusText = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "approved") return "Approved";
    if (s === "rejected") return "Rejected";
    return "Pending";
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <aside className="lg:col-span-1 bg-[#0F2747] text-white rounded-3xl p-5 shadow-lg">
          <Link to="/" className="flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <FaBookOpen className="text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold">StudyGroup</h1>
          </Link>

          <nav className="space-y-3">
            <button
              onClick={() => setActiveSection("dashboard")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "dashboard"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaChartBar />
              Dashboard
            </button>

            <button
              onClick={() => setActiveSection("creators")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "creators"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaUsers />
              Creators
            </button>

            <button
              onClick={() => setActiveSection("groups")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "groups"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaLayerGroup />
              Groups
            </button>
          </nav>
        </aside>

        {/* Main */}
        <main className="lg:col-span-3 bg-white rounded-3xl shadow-lg border p-5 md:p-8">
          {loadErr && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-red-800 text-sm">
              {loadErr}
            </div>
          )}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900">
              Welcome:{" "}
              <span className="text-blue-600">{currentUser.fullName}</span>{" "}
              <span className="text-slate-500">(Admin)</span>
            </h2>
          </div>

          {/* Dashboard */}
          {activeSection === "dashboard" && (
            <div className="space-y-8">
              {/* Stats */}
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Students</p>
                  <h3 className="text-3xl font-bold text-blue-600 mt-2">
                    {stats?.studentsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">All Creators</p>
                  <h3 className="text-3xl font-bold text-slate-900 mt-2">
                    {stats?.allCreatorsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Pending Creators</p>
                  <h3 className="text-3xl font-bold text-amber-500 mt-2">
                    {stats?.pendingCreatorsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Approved Creators</p>
                  <h3 className="text-3xl font-bold text-green-600 mt-2">
                    {stats?.approvedCreatorsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Rejected Creators</p>
                  <h3 className="text-3xl font-bold text-red-500 mt-2">
                    {stats?.rejectedCreatorsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">All Groups</p>
                  <h3 className="text-3xl font-bold text-slate-900 mt-2">
                    {stats?.allGroupsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Pending Groups</p>
                  <h3 className="text-3xl font-bold text-amber-500 mt-2">
                    {stats?.pendingGroupsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Approved Groups</p>
                  <h3 className="text-3xl font-bold text-green-600 mt-2">
                    {stats?.approvedGroupsCount ?? 0}
                  </h3>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Rejected Groups</p>
                  <h3 className="text-3xl font-bold text-red-500 mt-2">
                    {stats?.rejectedGroupsCount ?? 0}
                  </h3>
                </div>
              </div>

              {/* Pending Creator Requests */}
              <section>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Pending Creator Requests
                </h3>

                {pendingCreators.length === 0 ? (
                  <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                    No pending creator requests.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingCreators.map((creator) => (
                      <div
                        key={creator.id}
                        className="p-4 rounded-2xl border bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                      >
                        <div>
                          <h4 className="font-bold text-slate-900">
                            {creator.fullName}
                          </h4>
                          <p className="text-sm text-slate-500">
                            {creator.email}
                          </p>
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={() => handleApproveCreator(creator.id)}
                            className="px-5 py-2 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition"
                          >
                            Approve
                          </button>

                          <button
                            onClick={() => handleRejectCreator(creator.id)}
                            className="px-5 py-2 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Pending Group Requests */}
              <section>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Pending Group Requests
                </h3>

                {pendingGroups.length === 0 ? (
                  <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                    No pending groups.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingGroups.map((group) => (
                      <div
                        key={group.id}
                        className="p-4 rounded-2xl border bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={group.image || placeholderGroupImage}
                            alt={group.subject}
                            className="w-14 h-14 rounded-xl object-cover"
                          />

                          <div>
                            <h4 className="font-bold text-slate-900">
                              {group.subject}
                            </h4>
                            <p className="text-sm text-slate-500">
                              Creator: {group.creatorName}
                            </p>
                            <p className="text-sm text-slate-500">
                              Subject: {group.subject}
                            </p>
                            <p className="text-sm text-slate-600 mt-1">
                              Roster:{" "}
                              <span className="font-medium text-slate-800">
                                1 creator + {group.approvedMemberCount ?? 0}{" "}
                                approved student(s)
                              </span>{" "}
                              (max {group.maximumMembers}). Pending join
                              requests: {group.pendingJoinRequestCount ?? 0}.
                            </p>
                            <Link
                              to={`/groups/${group.id}`}
                              className="text-sm text-blue-600 font-medium hover:underline mt-1 inline-block"
                            >
                              View group page (full member names)
                            </Link>
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={() => handleApproveGroup(group.id)}
                            className="px-5 py-2 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition"
                          >
                            Approve
                          </button>

                          <button
                            onClick={() => handleRejectGroup(group.id)}
                            className="px-5 py-2 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Creators */}
          {activeSection === "creators" && (
            <div className="space-y-8">
              <section>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  All Creators
                </h3>

                {allCreators.length === 0 ? (
                  <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                    No creators found.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {allCreators.map((creator) => (
                      <div
                        key={creator.id}
                        className="p-4 rounded-2xl border bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                      >
                        <div>
                          <h4 className="font-bold text-slate-900">
                            {creator.fullName}
                          </h4>
                          <p className="text-sm text-slate-500">
                            {creator.email}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeClass(
                              creator.status
                            )}`}
                          >
                            {getStatusText(creator.status)}
                          </span>

                          {creator.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleApproveCreator(creator.id)}
                                className="px-4 py-2 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition"
                              >
                                <FaUserCheck />
                              </button>

                              <button
                                onClick={() => handleRejectCreator(creator.id)}
                                className="px-4 py-2 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition"
                              >
                                <FaUserTimes />
                              </button>
                            </>
                          )}
                          {creator.status === "approved" && (
                            <span className="text-green-600">
                              <FaCheckCircle />
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Groups */}
          {activeSection === "groups" && (
            <div className="space-y-8">
              <section>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  All Groups
                </h3>

                {allGroups.length === 0 ? (
                  <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                    No groups found.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {allGroups.map((group) => (
                      <div
                        key={group.id}
                        className="p-4 rounded-2xl border bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={group.image || placeholderGroupImage}
                            alt={group.subject}
                            className="w-14 h-14 rounded-xl object-cover"
                          />

                          <div>
                            <h4 className="font-bold text-slate-900">
                              {group.subject}
                            </h4>
                            <p className="text-sm text-slate-500">
                              Creator: {group.creatorName}
                            </p>
                            <p className="text-sm text-slate-500">
                              Subject: {group.subject}
                            </p>
                            <p className="text-sm text-slate-600 mt-1">
                              Roster:{" "}
                              <span className="font-medium text-slate-800">
                                1 creator + {group.approvedMemberCount ?? 0}{" "}
                                approved student(s)
                              </span>{" "}
                              (max {group.maximumMembers}). Pending join
                              requests: {group.pendingJoinRequestCount ?? 0}.
                            </p>
                            <Link
                              to={`/groups/${group.id}`}
                              className="text-sm text-blue-600 font-medium hover:underline mt-1 inline-block"
                            >
                              View group page (full member names)
                            </Link>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeClass(
                              group.status
                            )}`}
                          >
                            {getStatusText(group.status)}
                          </span>

                          {group.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleApproveGroup(group.id)}
                                className="px-4 py-2 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition"
                              >
                                <FaCheckCircle />
                              </button>

                              <button
                                onClick={() => handleRejectGroup(group.id)}
                                className="px-4 py-2 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition"
                              >
                                <FaTimesCircle />
                              </button>
                            </>
                          )}

                          {group.status === "approved" && (
                            <span className="text-green-600">
                              <FaCheckCircle />
                            </span>
                          )}

                          {group.status === "rejected" && (
                            <span className="text-red-600">
                              <FaTimesCircle />
                            </span>
                          )}

                          {group.status === "pending" && (
                            <span className="text-amber-500">
                              <FaClock />
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
