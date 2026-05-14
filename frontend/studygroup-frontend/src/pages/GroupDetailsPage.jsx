import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaRegCommentDots,
  FaBookOpen,
  FaUsers,
  FaClock,
  FaDownload,
  FaExternalLinkAlt,
  FaUpload,
} from "react-icons/fa";
import { createDiscussionConnection } from "../api/discussionSocket.js";
import {
  groupsApi,
  joinRequestsApi,
  discussionApi,
  formatMeetingSchedule,
  isGroupMember,
  recordStudentJoinRequest,
} from "../services/studyGroupApi.js";
import { addNotification } from "../utils/notifications.js";

function mergeComment(prev, id, sender, text) {
  if (prev.some((x) => x.id === id)) return prev;
  return [...prev, { id, sender, text }];
}

export default function GroupDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const groupId = Number(id);

  const [group, setGroup] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);

  const [membership, setMembership] = useState({
    isMember: false,
    hasPendingRequest: false,
  });

  const [activeTab, setActiveTab] = useState("about");
  const [discussionComments, setDiscussionComments] = useState([]);
  const [discussionLoading, setDiscussionLoading] = useState(false);
  const [discussionPost, setDiscussionPost] = useState("");
  const hubRef = useRef(null);

  const [materialTitle, setMaterialTitle] = useState("");
  const [materialFile, setMaterialFile] = useState(null);
  const [materialSaving, setMaterialSaving] = useState(false);

  const loadGroup = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const g = await groupsApi.get(groupId);
      const token = localStorage.getItem("accessToken");
      const u = JSON.parse(localStorage.getItem("loggedInUser") || "null");

      let materials = [];
      if (token) {
        try {
          if (await isGroupMember(groupId)) {
            materials = await groupsApi.listMaterials(groupId);
          }
        } catch {
          materials = [];
        }
      }

      let memberList = [g.creatorName || "Creator"];
      let membersLabel = `Up to ${g.maximumMembers ?? 0} members (max)`;
      let creatorEmail = g.creatorEmail || "";

      if (token && (u?.role === "admin" || (await isGroupMember(groupId)))) {
        try {
          const roster = await groupsApi.membersRoster(groupId);
          creatorEmail = roster.creatorEmail || creatorEmail;
          const students = roster.studentMembers || [];
          memberList = [
            `${roster.creatorName} (creator)`,
            ...students.map((s) => `${s.name} — ${s.email}`),
          ];
          membersLabel = `${roster.totalMemberCount} / ${roster.maximumMembers} members (max)`;
        } catch {
          if (token && u?.role === "creator") {
            try {
              const mine = await groupsApi.mineCreator();
              const owns = (mine || []).some((x) => x.id === g.id);
              if (owns) {
                const reqs = await joinRequestsApi.forGroup(groupId);
                const names = (reqs || [])
                  .filter((r) => r.status === "Approved")
                  .map((r) => `${r.studentName} — ${r.studentEmail}`);
                memberList = [`${g.creatorName} (creator)`, ...names].filter(
                  Boolean
                );
              }
            } catch {
              /* ignore */
            }
          }
        }
      }

      const title = g.subject || "Study group";
      setGroup({
        id: g.id,
        title,
        creator: g.creatorName || "Creator",
        creatorEmail,
        members: membersLabel,
        meeting: formatMeetingSchedule(g.meetingSchedule),
        type: g.meetingType || "Online",
        subject: g.subject || "General",
        description: g.description || "",
        image:
          g.image ||
          "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900",
        materials: (materials || []).map((m) => ({
          id: m.id,
          name: m.title,
          fileUrl: m.fileUrl,
          uploadedBy: m.uploadedBy,
        })),
        memberList: Array.from(new Set(memberList)),
        status: (g.status || "").toLowerCase(),
      });
    } catch (e) {
      setLoadError(e.message || "Failed to load group");
      setGroup(null);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  const refreshMembership = useCallback(async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setMembership({ isMember: false, hasPendingRequest: false });
      return;
    }
    try {
      const m = await groupsApi.membership(groupId);
      setMembership({
        isMember: !!m.isMember,
        hasPendingRequest: !!m.hasPendingRequest,
      });
    } catch {
      setMembership({ isMember: false, hasPendingRequest: false });
    }
  }, [groupId]);

  useEffect(() => {
    refreshMembership();
  }, [refreshMembership, group?.id]);

  const loadDiscussion = useCallback(async () => {
    if (!localStorage.getItem("accessToken")) return;
    setDiscussionLoading(true);
    try {
      const list = await discussionApi.list(groupId);
      setDiscussionComments(
        (list || []).map((c) => ({
          id: c.id,
          sender: c.userName,
          text: c.content,
        }))
      );
    } catch {
      setDiscussionComments([]);
    } finally {
      setDiscussionLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    if (activeTab === "discussion") loadDiscussion();
  }, [activeTab, loadDiscussion]);

  useEffect(() => {
    if (activeTab !== "discussion" || !membership.isMember) return;
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    const connection = createDiscussionConnection(groupId, (message) => {
      const mid = message.id ?? message.Id;
      const sender = message.userName ?? message.UserName;
      const text = message.content ?? message.Content;
      setDiscussionComments((prev) => mergeComment(prev, mid, sender, text));
    });

    hubRef.current = connection;

    return () => {
      const c = hubRef.current;
      hubRef.current = null;
      if (c) {
        (async () => {
          try {
            await c.invoke("LeaveGroupRoom", groupId);
          } catch {
            /* ignore */
          }
          try {
            await c.stop();
          } catch {
            /* ignore */
          }
        })();
      }
    };
  }, [activeTab, membership.isMember, groupId]);

  const getCurrentUser = () => {
    const loggedInUser = localStorage.getItem("loggedInUser");
    return loggedInUser ? JSON.parse(loggedInUser) : null;
  };

  const getCurrentRequestStatus = () => {
    if (membership.isMember) return "Approved";
    if (membership.hasPendingRequest) return "Pending";
    return null;
  };

  const handleJoinRequest = async () => {
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    const currentUser = getCurrentUser();

    if (!isLoggedIn || !currentUser) {
      alert("Please login first to send a join request.");
      navigate("/login");
      return;
    }

    if (currentUser.role !== "student") {
      alert("Only students can request to join a study group.");
      return;
    }

    if (
      currentUser.email &&
      group?.creatorEmail &&
      currentUser.email.toLowerCase() === group.creatorEmail.toLowerCase()
    ) {
      alert("You cannot join your own group.");
      return;
    }

    if (membership.isMember) {
      alert("You are already a member of this group.");
      return;
    }

    if (membership.hasPendingRequest) {
      alert("You already sent a join request to this group.");
      return;
    }

    try {
      await joinRequestsApi.create(groupId);
      recordStudentJoinRequest(groupId, group?.title);
      addNotification({
        type: "join-request",
        title: "Join request sent",
        message: `You requested to join "${group?.title}".`,
        userEmail: currentUser.email,
        groupId,
        groupTitle: group?.title,
        forEveryone: false,
      });
      if (group?.creatorEmail) {
        addNotification({
          type: "join-request",
          title: "New join request",
          message: `${currentUser.fullName} requested to join "${group?.title}".`,
          userEmail: group.creatorEmail,
          groupId,
          groupTitle: group?.title,
          forEveryone: false,
        });
      }
      await refreshMembership();
      alert(`Join request sent to ${group.title}`);
    } catch (e) {
      alert(e.message || "Could not send request");
    }
  };

  const handleCancelJoinRequest = async () => {
    alert(
      "The API does not expose cancel for join requests. Your request remains pending until the group creator responds."
    );
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    const title = materialTitle.trim();
    if (!title || !materialFile) {
      alert("Enter a title and select a file to upload.");
      return;
    }
    setMaterialSaving(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("file", materialFile);

      await groupsApi.addMaterial(groupId, formData);
      addNotification({
        type: "material",
        title: "Material added",
        message: `You added "${title}" to "${group?.title}".`,
        forEveryone: true,
        groupId,
        groupTitle: group?.title,
      });
      setMaterialTitle("");
      setMaterialFile(null);
      // Reset the file input element manually
      const fileInput = document.getElementById("material-file-upload");
      if (fileInput) fileInput.value = "";
      await loadGroup();
    } catch (err) {
      alert(err.message || "Could not add material");
    } finally {
      setMaterialSaving(false);
    }
  };

  const renderRequestActionButton = () => {
    const requestStatus = getCurrentRequestStatus();

    if (requestStatus === "Approved" || membership.isMember) {
      return (
        <p className="text-slate-600 text-sm">
          You are a member of this group.
        </p>
      );
    }

    if (requestStatus === "Pending") {
      return (
        <div className="space-y-2">
          <p className="text-amber-700 text-sm font-medium">
            Your join request is pending creator approval.
          </p>
          <button
            type="button"
            onClick={handleCancelJoinRequest}
            className="px-8 py-3 rounded-xl bg-slate-200 text-slate-700 font-semibold transition duration-300 hover:bg-slate-300"
          >
            About cancelling
          </button>
        </div>
      );
    }

    return (
      <button
        onClick={handleJoinRequest}
        className="px-8 py-3 rounded-xl bg-blue-600 text-white font-semibold transition duration-300 hover:bg-blue-700 hover:scale-[1.03] hover:shadow-md active:scale-[0.98]"
      >
        Join Request
      </button>
    );
  };

  const handlePostDiscussion = async () => {
    const text = discussionPost.trim();
    if (!text) return;
    const currentUser = getCurrentUser();
    try {
      const created = await discussionApi.post(groupId, text);
      setDiscussionPost("");
      const mid = created?.id ?? created?.Id;
      const sender = created?.userName ?? created?.UserName ?? currentUser?.fullName;
      const content = created?.content ?? created?.Content ?? text;
      setDiscussionComments((prev) => mergeComment(prev, mid, sender, content));
      addNotification({
        type: "discussion",
        title: "New discussion message",
        message: `${sender} commented in "${group?.title}".`,
        forEveryone: true,
        groupId,
        groupTitle: group?.title,
      });
    } catch (e) {
      alert(e.message || "Could not post");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <p className="text-slate-600">Loading group…</p>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl border shadow-lg p-8 text-center max-w-xl w-full">
          <h2 className="text-3xl font-bold text-slate-900 mb-3">
            Group not found
          </h2>
          <p className="text-slate-500 mb-2">{loadError}</p>
          <p className="text-slate-500 mb-6">
            This group does not exist or is not visible with your account.
          </p>
          <Link
            to="/groups"
            className="inline-flex items-center px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
          >
            Back to Browse Groups
          </Link>
        </div>
      </div>
    );
  }

  const canUploadMaterials =
    membership.isMember && group.status === "approved";

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-[32px] border shadow-lg p-5 md:p-8 transition duration-300 hover:shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 transition duration-300 hover:bg-blue-100 hover:text-blue-600 hover:scale-105"
            >
              <FaArrowLeft className="text-lg" />
            </button>

            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
              Group Details
            </h1>

            <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 transition duration-300 hover:bg-blue-100 hover:text-blue-600">
              <FaRegCommentDots className="text-lg" />
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white border rounded-3xl p-5 md:p-6 transition duration-300 hover:shadow-md hover:-translate-y-1">
              <div className="flex flex-col md:flex-row gap-5">
                <div className="overflow-hidden rounded-2xl">
                  <img
                    src={group.image}
                    alt={group.title}
                    className="w-full md:w-52 h-44 object-cover transition duration-500 hover:scale-110"
                  />
                </div>

                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
                        {group.title}
                      </h2>
                      <p className="text-slate-600 mt-2 text-lg">
                        Creator: {group.creator}
                      </p>
                    </div>

                    <span
                      className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition duration-300 ${
                        group.type === "Online"
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-orange-100 text-orange-700 hover:bg-orange-200"
                      }`}
                    >
                      {group.type}
                    </span>
                  </div>

                  <div className="mt-5 grid sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 transition duration-300 hover:bg-blue-50">
                      <FaUsers className="text-blue-600" />
                      <span className="text-slate-700 font-medium">
                        Members: {group.members}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 transition duration-300 hover:bg-blue-50">
                      <FaClock className="text-blue-600" />
                      <span className="text-slate-700 font-medium">
                        Meeting: {group.meeting}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 border-b px-2">
              {["about", "members", "materials", "discussion"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`pb-3 text-sm md:text-base font-medium transition capitalize ${
                    activeTab === tab
                      ? "text-blue-600 border-b-2 border-blue-600"
                      : "text-slate-600 hover:text-blue-600"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === "about" && (
              <div className="bg-white border rounded-3xl p-5 md:p-6 transition duration-300 hover:shadow-md">
                <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                  About Group
                </h3>

                <p className="text-slate-700 leading-8 text-base md:text-lg">
                  {group.description}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  {renderRequestActionButton()}
                </div>
              </div>
            )}

            {activeTab === "members" && (
              <div className="bg-white border rounded-3xl p-5 md:p-6 transition duration-300 hover:shadow-md">
                <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                  Members
                </h3>
                <p className="text-sm text-slate-500 mb-4">
                  Roster includes the creator and every approved student. Admins
                  and group members see the full list from the server.
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  {(group.memberList || []).length === 0 ? (
                    <div className="text-slate-500">No members listed yet.</div>
                  ) : (
                    group.memberList.map((member, index) => (
                      <div
                        key={`${member}-${index}`}
                        className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 transition duration-300 hover:bg-blue-50 hover:-translate-y-1"
                      >
                        <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center">
                          <FaBookOpen className="text-blue-600" />
                        </div>

                        <p className="font-medium text-slate-800 break-all">
                          {member}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "materials" && (
              <div className="bg-white border rounded-3xl p-5 md:p-6 transition duration-300 hover:shadow-md">
                <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                  Materials
                </h3>

                {canUploadMaterials ? (
                  <form
                    onSubmit={handleAddMaterial}
                    className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <p className="text-sm text-slate-600">
                      Upload a file from your device (PDF, doc, zip, etc.).
                    </p>
                    <input
                      type="text"
                      value={materialTitle}
                      onChange={(e) => setMaterialTitle(e.target.value)}
                      placeholder="Material title"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      id="material-file-upload"
                      type="file"
                      onChange={(e) => setMaterialFile(e.target.files[0])}
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                    <button
                      type="submit"
                      disabled={materialSaving}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60"
                    >
                      <FaUpload />
                      {materialSaving ? "Uploading…" : "Upload file"}
                    </button>
                  </form>
                ) : (
                  <p className="text-slate-600 text-sm mb-4">
                    Join this group and wait for admin approval to add materials.
                  </p>
                )}

                <div className="space-y-3">
                  {group.materials.length === 0 ? (
                    <div className="text-slate-500">No materials uploaded yet.</div>
                  ) : (
                    group.materials.map((file) => (
                      <div
                        key={file.id}
                        className="p-4 rounded-2xl bg-slate-50 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition duration-300 hover:bg-blue-50 hover:border-blue-200"
                      >
                        <div>
                          <span className="text-slate-700 font-medium block">
                            {file.name}
                          </span>
                          {file.uploadedBy && (
                            <span className="text-xs text-slate-500">
                              Uploaded by {file.uploadedBy}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <a
                            href={file.fileUrl.startsWith('/') ? `http://localhost:5118${file.fileUrl}` : file.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-700"
                          >
                            <FaExternalLinkAlt />
                            Open
                          </a>

                          <a
                            href={file.fileUrl.startsWith('/') ? `http://localhost:5118${file.fileUrl}` : file.fileUrl}
                            download
                            className="inline-flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-700"
                          >
                            <FaDownload />
                            Download
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "discussion" && (
              <div className="bg-white border rounded-3xl p-5 md:p-6 transition duration-300 hover:shadow-md">
                <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                  Discussion
                </h3>
                {!localStorage.getItem("accessToken") ? (
                  <p className="text-slate-600">Login to view and post discussion.</p>
                ) : !membership.isMember ? (
                  <p className="text-slate-600">
                    Join this group to participate in the discussion. Open this tab
                    while online to receive live updates from other members.
                  </p>
                ) : group.status !== "approved" ? (
                  <p className="text-slate-600">
                    Discussion opens after the group is approved by an admin.
                  </p>
                ) : (
                  <>
                    {discussionLoading ? (
                      <p className="text-slate-500">Loading messages…</p>
                    ) : (
                      <div className="space-y-3 mb-4 max-h-80 overflow-y-auto">
                        {discussionComments.map((msg) => (
                          <div
                            key={msg.id}
                            className="p-3 rounded-xl bg-slate-50 border"
                          >
                            <p className="font-semibold text-slate-800">
                              {msg.sender}
                            </p>
                            <p className="text-slate-600 mt-1">{msg.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={discussionPost}
                        onChange={(e) => setDiscussionPost(e.target.value)}
                        placeholder="Write a comment…"
                        className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={handlePostDiscussion}
                        className="px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                      >
                        Post
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="mt-6">
            <Link
              to="/groups"
              className="inline-flex items-center text-blue-600 font-medium hover:text-blue-700"
            >
              Back to Browse Groups
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
