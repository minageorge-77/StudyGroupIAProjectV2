const STORAGE_KEY = "notifications";

export const getNotifications = () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];
  try {
    return JSON.parse(saved);
  } catch {
    return [];
  }
};

/** Notifications visible to the logged-in user (own + broadcast). */
export const getNotificationsForCurrentUser = () => {
  const user = JSON.parse(localStorage.getItem("loggedInUser") || "null");
  const email = user?.email || "";
  return getNotifications().filter(
    (n) =>
      n.forEveryone === true ||
      !n.userEmail ||
      n.userEmail === email
  );
};

export const saveNotifications = (notifications) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("studygroup-notifications"));
  }
};

/**
 * @param {object} opts
 * @param {string} opts.type
 * @param {string} opts.title
 * @param {string} opts.message
 * @param {string} [opts.userEmail] — when empty and forEveryone is false, defaults to current user
 * @param {number|null} [opts.groupId]
 * @param {string} [opts.groupTitle]
 * @param {boolean} [opts.forEveryone] — show to every logged-in user (e.g. group discussion activity)
 */
export const addNotification = ({
  type,
  title,
  message,
  userEmail,
  groupId = null,
  groupTitle = "",
  forEveryone = false,
}) => {
  const current = JSON.parse(localStorage.getItem("loggedInUser") || "null");
  const resolvedEmail =
    forEveryone === true
      ? ""
      : userEmail !== undefined && userEmail !== null && userEmail !== ""
        ? userEmail
        : current?.email || "";

  const rows = getNotifications();
  const newNotification = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    type,
    title,
    message,
    userEmail: resolvedEmail,
    groupId,
    groupTitle,
    forEveryone: !!forEveryone,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  saveNotifications([newNotification, ...rows]);
};

export const markNotificationAsRead = (notificationId) => {
  const currentNotifications = getNotifications();

  const updatedNotifications = currentNotifications.map((notification) =>
    notification.id === notificationId
      ? { ...notification, isRead: true }
      : notification
  );

  saveNotifications(updatedNotifications);
};

export const markAllNotificationsAsRead = (userEmail) => {
  const currentNotifications = getNotifications();

  const updatedNotifications = currentNotifications.map((notification) =>
    notification.userEmail === userEmail || !notification.userEmail
      ? { ...notification, isRead: true }
      : notification
  );

  saveNotifications(updatedNotifications);
};
