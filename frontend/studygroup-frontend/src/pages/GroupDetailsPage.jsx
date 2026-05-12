import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as signalR from "@microsoft/signalr";
import {
  FaArrowLeft,
  FaPaperPlane,
  FaRegCommentDots,
  FaBookOpen,
  FaUsers,
  FaClock,
  FaDownload,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { hubUrl } from "../services/studyGroupApi.js";
import {
  groupsApi,
  joinRequestsApi,
  discussionApi,
  chatApi,
} from "../services/studyGroupApi.js";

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

  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isSending, setIsSending] = useState(false);

  const loadGroup = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const g = await groupsApi.get(groupId);
      setGroup({
        id: g.id,
        title: g.title,
        creator: g.creatorName || "Creator",
        creatorEmail: g.creatorEmail || "",
        members: g.members,
        meeting: g.time || "Not specified",
        type: g.type || "Online",
        subject: g.subject || "General",
        description: g.description || "",
        image:
          g.image ||
          "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900",
        materials: (g.materials || []).map((m) => ({
          id: m.id,
          name: m.name,
          fileUrl: m.fileUrl,
        })),
        memberList: g.memberList || [],
        status: g.status,
      });
      setMessages([
        {
          id: 1,
          sender: "StudyBot",
          text: `Hi! I can help you with info about ${g.title}.`,
          type: "bot",
        },
      ]);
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
          sender: c.sender,
          text: c.text,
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

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl("/hubs/study-group"), {
        accessTokenFactory: () => token,
        withCredentials: true,
      })
      .withAutomaticReconnect()
      .build();

    hubRef.current = connection;

    connection.on("NewComment", (comment) => {
      setDiscussionComments((prev) => [
        ...prev,
        { id: comment.id, sender: comment.sender, text: comment.text },
      ]);
    });

    (async () => {
      try {
        await connection.start();
        await connection.invoke("JoinStudyGroup", groupId);
      } catch {
        /* hub optional */
      }
    })();

    return () => {
      (async () => {
        try {
          await connection.invoke("LeaveStudyGroup", groupId);
        } catch {
          /* ignore */
        }
        await connection.stop();
      })();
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
      await refreshMembership();
      alert(`Join request sent to ${group.title}`);
    } catch (e) {
      alert(e.message || "Could not send request");
    }
  };

  const handleCancelJoinRequest = async () => {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      navigate("/login");
      return;
    }
    try {
      await joinRequestsApi.cancel(groupId);
      await refreshMembership();
      alert("Join request cancelled successfully.");
    } catch (e) {
      alert(e.message || "Could not cancel");
    }
  };

  const handleLeaveGroup = async () => {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      navigate("/login");
      return;
    }
    try {
      await joinRequestsApi.leave(groupId);
      await refreshMembership();
      alert(`You left "${group.title}" successfully.`);
    } catch (e) {
      alert(e.message || "Could not leave");
    }
  };

  const renderRequestActionButton = () => {
    const requestStatus = getCurrentRequestStatus();

    if (requestStatus === "Approved" || membership.isMember) {
      return (
        <button
          onClick={handleLeaveGroup}
          className="px-8 py-3 rounded-xl bg-red-500 text-white font-semibold transition duration-300 hover:bg-red-600 hover:scale-[1.03] hover:shadow-md active:scale-[0.98]"
        >
          Leave Group
        </button>
      );
    }

    if (requestStatus === "Pending") {
      return (
        <button
          onClick={handleCancelJoinRequest}
          className="px-8 py-3 rounded-xl bg-amber-500 text-white font-semibold transition duration-300 hover:bg-amber-600 hover:scale-[1.03] hover:shadow-md active:scale-[0.98]"
        >
          Cancel Request
        </button>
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

  const sendMessageToBot = async (messageText) => {
    try {
      const data = await chatApi.groupAssistant({
        groupId: group.id,
        groupTitle: group.title,
        subject: group.subject,
        creator: group.creator,
        members: group.members,
        meeting: group.meeting,
        userMessage: messageText,
      });
      return data.reply || "No reply received.";
    } catch {
      return "The assistant is temporarily unavailable.";
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isSending) return;

    const userMessageText = inputMessage.trim();

    const userMessage = {
      id: Date.now(),
      sender: "You",
      text: userMessageText,
      type: "user-self",
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsSending(true);

    const botReply = await sendMessageToBot(userMessageText);

    const botMessage = {
      id: Date.now() + 1,
      sender: "StudyBot",
      text: botReply,
      type: "bot",
    };

    setMessages((prev) => [...prev, botMessage]);
    setIsSending(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSendMessage();
    }
  };

  const handlePostDiscussion = async () => {
    const text = discussionPost.trim();
    if (!text) return;
    try {
      await discussionApi.post(groupId, text);
      setDiscussionPost("");
      await loadDiscussion();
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

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-[32px] border shadow-lg p-5 md:p-8 transition duration-300 hover:shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <button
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

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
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

                  <div className="grid sm:grid-cols-2 gap-4">
                    {(group.memberList || []).length === 0 ? (
                      <div className="text-slate-500">No members listed yet.</div>
                    ) : (
                      group.memberList.map((member, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 transition duration-300 hover:bg-blue-50 hover:-translate-y-1"
                        >
                          <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center">
                            <FaBookOpen className="text-blue-600" />
                          </div>

                          <p className="font-medium text-slate-800">{member}</p>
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

                  <div className="space-y-3">
                    {group.materials.length === 0 ? (
                      <div className="text-slate-500">No materials uploaded yet.</div>
                    ) : (
                      group.materials.map((file) => (
                        <div
                          key={file.id}
                          className="p-4 rounded-2xl bg-slate-50 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition duration-300 hover:bg-blue-50 hover:border-blue-200"
                        >
                          <span className="text-slate-700 font-medium">
                            {file.name}
                          </span>

                          <div className="flex items-center gap-3">
                            <a
                              href={file.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-700"
                            >
                              <FaExternalLinkAlt />
                              Open
                            </a>

                            <a
                              href={file.fileUrl}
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
                      Join this group to participate in the discussion (real-time
                      updates use SignalR when you are a member).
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

            <div className="lg:col-span-1">
              <div className="bg-white border rounded-3xl p-5 md:p-6 h-full min-h-[650px] flex flex-col transition duration-300 hover:shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl font-bold text-slate-900">
                    StudyBot Chat
                  </h3>

                  <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                    AI Ready
                  </span>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto pr-1 mb-4 min-h-[420px]">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.type === "user-self"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-4 py-3 shadow-sm transition duration-300 ${
                          message.type === "bot"
                            ? "bg-blue-50 text-slate-800 border border-blue-100 hover:bg-blue-100"
                            : message.type === "user-self"
                              ? "bg-blue-600 text-white hover:bg-blue-700"
                              : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                        }`}
                      >
                        <p className="text-xs font-semibold mb-1">
                          {message.sender}
                        </p>
                        <p className="text-sm leading-6">{message.text}</p>
                      </div>
                    </div>
                  ))}

                  {isSending && (
                    <div className="flex justify-start">
                      <div className="max-w-[90%] rounded-2xl px-4 py-3 shadow-sm bg-blue-50 text-slate-800 border border-blue-100">
                        <p className="text-xs font-semibold mb-1">StudyBot</p>
                        <p className="text-sm leading-6">Typing...</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-auto">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your message..."
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-300 hover:border-blue-400"
                  />

                  <button
                    onClick={handleSendMessage}
                    disabled={isSending}
                    className={`w-12 h-12 rounded-xl text-white flex items-center justify-center transition duration-300 ${
                      isSending
                        ? "bg-slate-400 cursor-not-allowed"
                        : "bg-blue-600 hover:bg-blue-700 hover:scale-105 hover:shadow-md active:scale-[0.98]"
                    }`}
                  >
                    <FaPaperPlane />
                  </button>
                </div>
              </div>
            </div>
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
