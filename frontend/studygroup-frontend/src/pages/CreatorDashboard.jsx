import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaBookOpen,
  FaClipboardList,
  FaFolderOpen,
  FaComments,
  FaPlus,
  FaArrowLeft,
  FaBell,
  FaCheckCircle,
  FaSignOutAlt,
  FaTrash,
  FaClock,
  FaTimesCircle,
} from "react-icons/fa";
import {
  groupsApi,
  joinRequestsApi,
  notificationsApi,
  formatMeetingSchedule,
} from "../services/studyGroupApi.js";
import { addNotification } from "../utils/notifications.js";

export default function CreatorDashboard() {
  const navigate = useNavigate();

  const currentUser = JSON.parse(localStorage.getItem("loggedInUser") || "null") || {
    fullName: "Creator",
    role: "creator",
    email: "",
  };

  const [creatorGroups, setCreatorGroups] = useState([]);
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loadErr, setLoadErr] = useState("");
  const [activeSection, setActiveSection] = useState("dashboard");
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [newMessages, setNewMessages] = useState({});
  const [groupMessages, setGroupMessages] = useState({});

  const myGroups = creatorGroups;

  const refresh = async () => {
    setLoadErr("");
    try {
      const [grps, reqs, notes] = await Promise.all([
        groupsApi.mineCreator(),
        joinRequestsApi.forCreator(),
        notificationsApi.list(),
      ]);
      const gList = Array.isArray(grps)
        ? grps.map((g) => ({
            id: g.id,
            title: g.subject,
            subject: g.subject,
            description: g.description,
            maximumMembers: g.maximumMembers,
            image:
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600",
            type: g.meetingType || "Online",
            members: `Up to ${g.maximumMembers ?? "?"}`,
            meeting: formatMeetingSchedule(g.meetingSchedule),
            status: (g.status || "").toLowerCase(),
          }))
        : [];
      setCreatorGroups(gList);
      setGroupMessages(
        gList.reduce((acc, g) => {
          acc[g.id] = acc[g.id] || [];
          return acc;
        }, {})
      );
      setRequests(Array.isArray(reqs) ? reqs : []);
      setNotifications(Array.isArray(notes) ? notes : []);
    } catch (e) {
      setLoadErr(e.message || "Failed to load dashboard");
    }
  };

  useEffect(() => {
    const id = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(id);
  }, [activeSection]);

  useEffect(() => {
    const onNotify = () => {
      void notificationsApi.list().then((rows) => setNotifications(rows));
    };
    window.addEventListener("studygroup-notifications", onNotify);
    return () => window.removeEventListener("studygroup-notifications", onNotify);
  }, []);

  const pendingRequests = requests.filter((req) => req.status === "Pending");
  const approvedRequests = requests.filter((req) => req.status === "Approved");
  const rejectedRequests = requests.filter((req) => req.status === "Rejected");
  const creatorNotifications = notifications;

  const handleApprove = async (requestId) => {
    const req = requests.find((r) => r.id === requestId);
    try {
      await joinRequestsApi.approve(requestId);
      const me = JSON.parse(localStorage.getItem("loggedInUser") || "null");
      addNotification({
        type: "join-request",
        title: "Join request approved",
        message: `You approved ${req?.userName || "a student"} for "${req?.groupTitle || "your group"}".`,
        userEmail: me?.email || "",
        groupId: req?.groupId,
        groupTitle: req?.groupTitle,
        forEveryone: false,
      });
      if (req?.userEmail) {
        addNotification({
          type: "join-request",
          title: "Request approved",
          message: `You were approved to join "${req?.groupTitle || "a study group"}".`,
          userEmail: req.userEmail,
          groupId: req?.groupId,
          groupTitle: req?.groupTitle,
          forEveryone: false,
        });
      }
      await refresh();
      alert(`Approved request for ${req?.userName || requestId}`);
    } catch (e) {
      alert(e.message || "Could not approve request");
    }
  };

  const handleReject = async (requestId) => {
    const req = requests.find((r) => r.id === requestId);
    try {
      await joinRequestsApi.reject(requestId);
      const me = JSON.parse(localStorage.getItem("loggedInUser") || "null");
      addNotification({
        type: "join-request",
        title: "Join request rejected",
        message: `You rejected ${req?.userName || "a student"} for "${req?.groupTitle || "your group"}".`,
        userEmail: me?.email || "",
        groupId: req?.groupId,
        groupTitle: req?.groupTitle,
        forEveryone: false,
      });
      if (req?.userEmail) {
        addNotification({
          type: "join-request",
          title: "Request not approved",
          message: `Your request to join "${req?.groupTitle || "a study group"}" was rejected.`,
          userEmail: req.userEmail,
          groupId: req?.groupId,
          groupTitle: req?.groupTitle,
          forEveryone: false,
        });
      }
      await refresh();
      alert(`Rejected request for ${req?.userName || requestId}`);
    } catch (e) {
      alert(e.message || "Could not reject request");
    }
  };


  const handleManageGroup = (group) => {
    setSelectedGroup(group);
    setActiveSection("manageGroup");
  };

  const handleDeleteGroup = async (groupId, groupTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${groupTitle}"?`)) return;
    try {
      await groupsApi.delete(groupId);
      if (selectedGroup?.id === groupId) {
        setSelectedGroup(null);
        setActiveSection("myGroups");
      }
      await refresh();
      alert(`"${groupTitle}" deleted successfully.`);
    } catch (e) {
      alert(e.message || "Could not delete group");
    }
  };

  const handleSendMessage = (groupId) => {
    const messageText = (newMessages[groupId] || "").trim();
    if (!messageText) return;

    const targetGroup = myGroups.find((group) => group.id === groupId);

    if (targetGroup?.status !== "approved") {
      alert("You can send messages only after admin approves this group.");
      return;
    }

    const message = {
      id: `${groupId}-${messageText.length}-${(groupMessages[groupId] || []).length}`,
      sender: currentUser.fullName || "Creator",
      text: messageText,
    };

    setGroupMessages((prev) => ({
      ...prev,
      [groupId]: [...(prev[groupId] || []), message],
    }));

    setNewMessages((prev) => ({
      ...prev,
      [groupId]: "",
    }));

  };

  const renderNotificationIcon = (type) => {
    if (type === "join-request") {
      return <FaBell className="text-amber-500 mt-1" />;
    }

    if (type === "joined") {
      return <FaCheckCircle className="text-green-600 mt-1" />;
    }

    if (type === "left") {
      return <FaSignOutAlt className="text-red-500 mt-1" />;
    }

    return <FaBell className="text-blue-600 mt-1" />;
  };

  const getGroupStatusBadge = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "approved") {
      return "bg-green-100 text-green-700";
    }

    if (s === "rejected") {
      return "bg-red-100 text-red-700";
    }

    return "bg-amber-100 text-amber-700";
  };

  const getGroupStatusText = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "approved") return "Approved";
    if (s === "rejected") return "Rejected";
    return "Pending";
  };

  const getGroupStatusIcon = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "approved") return <FaCheckCircle />;
    if (s === "rejected") return <FaTimesCircle />;
    return <FaClock />;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-4 gap-6">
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
              <FaBookOpen />
              Dashboard
            </button>

            <button
              onClick={() => setActiveSection("myGroups")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "myGroups"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaClipboardList />
              My Groups
            </button>

            <button
              onClick={() => setActiveSection("requests")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "requests"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaClipboardList />
              Requests
            </button>

            <button
              onClick={() => setActiveSection("notifications")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "notifications"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaBell />
              Notifications
            </button>

            <button
              onClick={() => setActiveSection("materials")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "materials"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaFolderOpen />
              Materials
            </button>

            <button
              onClick={() => setActiveSection("messages")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                activeSection === "messages"
                  ? "bg-white/20"
                  : "hover:bg-white/10"
              }`}
            >
              <FaComments />
              Messages
            </button>
          </nav>
        </aside>

        <main className="lg:col-span-3 bg-white rounded-3xl shadow-lg border p-5 md:p-8">
          {loadErr && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-red-800 text-sm">
              {loadErr}
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <h2 className="text-3xl font-bold text-slate-900">
              Welcome:{" "}
              <span className="text-slate-900">{currentUser.fullName}</span>{" "}
              <span className="text-blue-600">(Creator)</span>
            </h2>

            <button
              onClick={() => navigate("/creator/create-group")}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white font-semibold hover:bg-blue-700 hover:scale-[1.02] transition duration-300 shadow-sm hover:shadow-md"
            >
              <FaPlus />
              Create New Group
            </button>
          </div>

          {activeSection === "dashboard" && (
            <div className="space-y-10">
              <section>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  My Groups
                </h3>

                {myGroups.length === 0 ? (
                  <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                    You have not created any groups yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myGroups.map((group) => (
                      <div
                        key={group.id}
                        className="flex items-center justify-between gap-4 p-4 rounded-2xl border bg-slate-50 transition duration-300 hover:bg-blue-50 hover:shadow-md"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={group.image}
                            alt={group.title}
                            className="w-14 h-14 rounded-xl object-cover"
                          />
                          <div>
                            <h4 className="text-xl font-bold text-slate-900">
                              {group.title}
                            </h4>

                            <div className="flex flex-wrap items-center gap-3 mt-1">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  group.type === "Online"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-orange-100 text-orange-700"
                                }`}
                              >
                                {group.type}
                              </span>

                              <span className="text-slate-600 font-medium">
                                {group.members}
                              </span>

                              <span
                                className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-2 ${getGroupStatusBadge(
                                  group.status
                                )}`}
                              >
                                {getGroupStatusIcon(group.status)}
                                {getGroupStatusText(group.status)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleManageGroup(group)}
                            className="px-5 py-2 rounded-xl bg-white border text-slate-700 font-medium hover:border-blue-400 hover:text-blue-600 hover:shadow-sm transition duration-300"
                          >
                            Manage
                          </button>

                          <button
                            onClick={() => handleDeleteGroup(group.id, group.title)}
                            className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 hover:text-red-700 transition duration-300 flex items-center justify-center"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Join Requests
                </h3>

                {pendingRequests.length === 0 ? (
                  <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                    No pending requests right now.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-2xl border bg-slate-50 transition duration-300 hover:bg-blue-50 hover:shadow-md"
                      >
                        <div>
                          <h4 className="text-lg font-bold text-slate-900">
                            {request.userName}
                          </h4>
                          <p className="text-sm text-slate-500 mt-1">
                            {request.userEmail}
                          </p>
                          <p className="text-sm text-slate-600 mt-1">
                            Requested to join:{" "}
                            <span className="font-semibold">
                              {request.groupTitle}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleApprove(request.id)}
                            className="px-5 py-2 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 hover:scale-[1.03] transition duration-300"
                          >
                            Approve
                          </button>

                          <button
                            onClick={() => handleReject(request.id)}
                            className="px-5 py-2 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 hover:scale-[1.03] transition duration-300"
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

          {activeSection === "myGroups" && (
            <section>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                My Groups
              </h3>

              {myGroups.length === 0 ? (
                <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                  You have not created any groups yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {myGroups.map((group) => (
                    <div
                      key={group.id}
                      className="flex items-center justify-between gap-4 p-4 rounded-2xl border bg-slate-50 transition duration-300 hover:bg-blue-50 hover:shadow-md"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={group.image}
                          alt={group.title}
                          className="w-14 h-14 rounded-xl object-cover"
                        />
                        <div>
                          <h4 className="text-xl font-bold text-slate-900">
                            {group.title}
                          </h4>

                          <div className="flex flex-wrap items-center gap-3 mt-1">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                group.type === "Online"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-orange-100 text-orange-700"
                              }`}
                            >
                              {group.type}
                            </span>

                            <span className="text-slate-600 font-medium">
                              {group.members}
                            </span>

                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-2 ${getGroupStatusBadge(
                                group.status
                              )}`}
                            >
                              {getGroupStatusIcon(group.status)}
                              {getGroupStatusText(group.status)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleManageGroup(group)}
                          className="px-5 py-2 rounded-xl bg-white border text-slate-700 font-medium hover:border-blue-400 hover:text-blue-600 hover:shadow-sm transition duration-300"
                        >
                          Manage
                        </button>

                        <button
                          onClick={() => handleDeleteGroup(group.id, group.title)}
                          className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 hover:text-red-700 transition duration-300 flex items-center justify-center"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === "requests" && (
            <section className="space-y-8">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Pending Requests
                </h3>
                {pendingRequests.length === 0 ? (
                  <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                    No pending requests.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingRequests.map((request) => (
                      <div
                        key={request.id}
                        className="p-4 rounded-2xl border bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {request.userName}
                          </p>
                          <p className="text-sm text-slate-500">
                            {request.userEmail}
                          </p>
                          <p className="text-sm text-slate-600">
                            {request.groupTitle}
                          </p>
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={() => handleApprove(request.id)}
                            className="px-5 py-2 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReject(request.id)}
                            className="px-5 py-2 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Approved Requests
                </h3>
                <div className="space-y-3">
                  {approvedRequests.length === 0 ? (
                    <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                      No approved requests yet.
                    </div>
                  ) : (
                    approvedRequests.map((request) => (
                      <div
                        key={request.id}
                        className="p-4 rounded-2xl border bg-white flex justify-between items-center"
                      >
                        <div>
                          <p className="font-semibold">{request.userName}</p>
                          <p className="text-sm text-slate-500">
                            {request.groupTitle}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                          Approved
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Rejected Requests
                </h3>
                <div className="space-y-3">
                  {rejectedRequests.length === 0 ? (
                    <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                      No rejected requests yet.
                    </div>
                  ) : (
                    rejectedRequests.map((request) => (
                      <div
                        key={request.id}
                        className="p-4 rounded-2xl border bg-white flex justify-between items-center"
                      >
                        <div>
                          <p className="font-semibold">{request.userName}</p>
                          <p className="text-sm text-slate-500">
                            {request.groupTitle}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                          Rejected
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {activeSection === "notifications" && (
            <section>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                Notifications
              </h3>

              {creatorNotifications.length === 0 ? (
                <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                  No notifications available.
                </div>
              ) : (
                <div className="space-y-4">
                  {creatorNotifications.map((note) => (
                    <div
                      key={note.id}
                      className="p-4 rounded-2xl border bg-slate-50 flex items-start gap-3"
                    >
                      {renderNotificationIcon(note.type)}

                      <div>
                        <p className="font-semibold text-slate-900">
                          {note.title}
                        </p>
                        <p className="text-slate-700 mt-1">{note.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === "materials" && (
            <section>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                Materials
              </h3>

              {myGroups.length === 0 ? (
                <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                  No groups available.
                </div>
              ) : (
                <div className="space-y-6">
                  {myGroups.map((group) => (
                    <div
                      key={group.id}
                      className="rounded-2xl border p-5 bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <h4 className="text-xl font-bold text-slate-900">
                          {group.title}
                        </h4>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getGroupStatusBadge(
                            group.status
                          )}`}
                        >
                          {getGroupStatusText(group.status)}
                        </span>
                      </div>

                      {group.status !== "approved" ? (
                        <div className="text-slate-500">
                          Materials will be available after admin approves this
                          group.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {(group.materials || []).length === 0 ? (
                            <div className="text-slate-500">
                              No materials uploaded yet.
                            </div>
                          ) : (
                            group.materials.map((material) => (
                              <div
                                key={material.id}
                                className="p-3 rounded-xl bg-white border flex items-center justify-between"
                              >
                                <span className="text-slate-700">
                                  {material.name}
                                </span>

                                <a
                                  href={material.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-600 font-medium hover:text-blue-700"
                                >
                                  Open
                                </a>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === "messages" && (
            <section>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                Group Messages
              </h3>

              {myGroups.length === 0 ? (
                <div className="p-6 rounded-2xl border bg-slate-50 text-slate-500">
                  No groups available.
                </div>
              ) : (
                <div className="space-y-6">
                  {myGroups.map((group) => (
                    <div
                      key={group.id}
                      className="rounded-2xl border p-5 bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <h4 className="text-xl font-bold text-slate-900">
                          {group.title}
                        </h4>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getGroupStatusBadge(
                            group.status
                          )}`}
                        >
                          {getGroupStatusText(group.status)}
                        </span>
                      </div>

                      {group.status !== "approved" ? (
                        <div className="text-slate-500">
                          Messages will be enabled after admin approves this
                          group.
                        </div>
                      ) : (
                        <>
                          <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                            {(groupMessages[group.id] || []).length === 0 ? (
                              <div className="text-slate-500">
                                No messages yet.
                              </div>
                            ) : (
                              (groupMessages[group.id] || []).map((msg) => (
                                <div
                                  key={msg.id}
                                  className="p-3 rounded-xl bg-white border"
                                >
                                  <p className="font-semibold text-slate-800">
                                    {msg.sender}
                                  </p>
                                  <p className="text-slate-600 mt-1">{msg.text}</p>
                                </div>
                              ))
                            )}
                          </div>

                          <div className="flex gap-3">
                            <input
                              type="text"
                              value={newMessages[group.id] || ""}
                              onChange={(e) =>
                                setNewMessages((prev) => ({
                                  ...prev,
                                  [group.id]: e.target.value,
                                }))
                              }
                              placeholder={`Send message to ${group.title}`}
                              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />

                            <button
                              onClick={() => handleSendMessage(group.id)}
                              className="px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                            >
                              Send
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === "manageGroup" && selectedGroup && (
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveSection("myGroups")}
                  className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-blue-100 hover:text-blue-600 transition"
                >
                  <FaArrowLeft />
                </button>

                <h3 className="text-2xl font-bold text-slate-900">
                  Manage Group: {selectedGroup.title}
                </h3>
              </div>

              <div className="rounded-2xl border p-5 bg-slate-50">
                <div className="flex items-center gap-4">
                  <img
                    src={selectedGroup.image}
                    alt={selectedGroup.title}
                    className="w-20 h-20 rounded-2xl object-cover"
                  />

                  <div>
                    <h4 className="text-2xl font-bold text-slate-900">
                      {selectedGroup.title}
                    </h4>
                    <p className="text-slate-600 mt-1">
                      Members: {selectedGroup.members}
                    </p>
                    <p className="text-slate-600">
                      Type: {selectedGroup.type}
                    </p>
                    <div className="mt-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getGroupStatusBadge(
                          selectedGroup.status
                        )}`}
                      >
                        {getGroupStatusText(selectedGroup.status)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {selectedGroup.status !== "approved" && (
                <div className="p-4 rounded-2xl border bg-amber-50 text-amber-700">
                  {selectedGroup.status === "pending"
                    ? "This group is waiting for admin approval."
                    : "This group was rejected by admin. You can delete it and create a new one."}
                </div>
              )}

              <div className="grid md:grid-cols-3 gap-4">
                <button
                  onClick={() => setActiveSection("requests")}
                  className="p-5 rounded-2xl border bg-white hover:bg-blue-50 hover:border-blue-300 transition text-left"
                >
                  <h4 className="text-lg font-bold text-slate-900">Requests</h4>
                  <p className="text-slate-500 mt-1">
                    Manage join requests for this group.
                  </p>
                </button>

                <button
                  onClick={() => setActiveSection("materials")}
                  className="p-5 rounded-2xl border bg-white hover:bg-blue-50 hover:border-blue-300 transition text-left"
                >
                  <h4 className="text-lg font-bold text-slate-900">Materials</h4>
                  <p className="text-slate-500 mt-1">
                    View and manage study materials.
                  </p>
                </button>

                <button
                  onClick={() => setActiveSection("messages")}
                  className="p-5 rounded-2xl border bg-white hover:bg-blue-50 hover:border-blue-300 transition text-left"
                >
                  <h4 className="text-lg font-bold text-slate-900">Messages</h4>
                  <p className="text-slate-500 mt-1">
                    Check group conversations.
                  </p>
                </button>
              </div>

              <button
                onClick={() =>
                  handleDeleteGroup(selectedGroup.id, selectedGroup.title)
                }
                className="px-6 py-3 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition"
              >
                Delete Group
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}