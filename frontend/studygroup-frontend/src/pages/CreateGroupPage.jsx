import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";
import { groupsApi } from "../services/studyGroupApi.js";

export default function CreateGroupPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    subject: "",
    description: "",
    maxMembers: "",
    type: "Online",
    meeting: "",
    location: "",
    image: "",
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Group name is required";
    }

    if (!formData.subject.trim()) {
      newErrors.subject = "Subject is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    if (!formData.maxMembers.trim()) {
      newErrors.maxMembers = "Max members is required";
    } else if (Number(formData.maxMembers) <= 0) {
      newErrors.maxMembers = "Max members must be greater than 0";
    }

    if (!formData.meeting.trim()) {
      newErrors.meeting = "Meeting schedule is required";
    } else if (Number.isNaN(new Date(formData.meeting).getTime())) {
      newErrors.meeting = "Enter a valid date and time";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const currentUser = JSON.parse(localStorage.getItem("loggedInUser") || "null");

    if (!currentUser) {
      alert("Please login first.");
      navigate("/login");
      return;
    }

    setSubmitting(true);
    try {
      const meetingSchedule = new Date(formData.meeting).toISOString();
      const description = formData.title.trim()
        ? `Group: ${formData.title.trim()}\n\n${formData.description.trim()}`
        : formData.description.trim();

      await groupsApi.create({
        subject: formData.subject.trim(),
        description,
        maximumMembers: Number(formData.maxMembers),
        meetingType: formData.type === "Offline" ? 2 : 1,
        location:
          formData.type === "Offline" ? formData.location.trim() || null : null,
        meetingSchedule,
      });

      alert("Group created successfully and is pending admin approval.");
      navigate("/creator/dashboard");
    } catch (err) {
      alert(err.message || "Could not create group");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-lg border p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-blue-100 hover:text-blue-600 transition"
          >
            <FaArrowLeft />
          </button>

          <h1 className="text-3xl font-bold text-slate-900">
            Create New Group
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block mb-2 font-medium text-slate-700">
              Group Name
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter group name"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.title && (
              <p className="text-red-500 text-sm mt-1">{errors.title}</p>
            )}
          </div>

          <div>
            <label className="block mb-2 font-medium text-slate-700">
              Subject
            </label>
            <input
              type="text"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              placeholder="Enter subject"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.subject && (
              <p className="text-red-500 text-sm mt-1">{errors.subject}</p>
            )}
          </div>

          <div>
            <label className="block mb-2 font-medium text-slate-700">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter group description"
              rows="4"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.description && (
              <p className="text-red-500 text-sm mt-1">{errors.description}</p>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block mb-2 font-medium text-slate-700">
                Max Members
              </label>
              <input
                type="number"
                name="maxMembers"
                value={formData.maxMembers}
                onChange={handleChange}
                placeholder="Enter max members"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.maxMembers && (
                <p className="text-red-500 text-sm mt-1">{errors.maxMembers}</p>
              )}
            </div>

            <div>
              <label className="block mb-2 font-medium text-slate-700">
                Meeting Type
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium text-slate-700">
              Meeting schedule
            </label>
            <input
              type="datetime-local"
              name="meeting"
              value={formData.meeting}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.meeting && (
              <p className="text-red-500 text-sm mt-1">{errors.meeting}</p>
            )}
            <p className="text-xs text-slate-500 mt-1">
              Used for search by meeting date and shown on the group card.
            </p>
          </div>

          {formData.type === "Offline" && (
            <div>
              <label className="block mb-2 font-medium text-slate-700">
                Location
              </label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Campus, room, or address"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.location && (
                <p className="text-red-500 text-sm mt-1">{errors.location}</p>
              )}
            </div>
          )}

          <div>
            <label className="block mb-2 font-medium text-slate-700">
              Image URL
            </label>
            <input
              type="text"
              name="image"
              value={formData.image}
              onChange={handleChange}
              placeholder="Paste image URL or leave empty"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 hover:scale-[1.01] transition duration-300 disabled:opacity-60"
          >
            {submitting ? "Creating…" : "Create Group"}
          </button>
        </form>
      </div>
    </div>
  );
}
