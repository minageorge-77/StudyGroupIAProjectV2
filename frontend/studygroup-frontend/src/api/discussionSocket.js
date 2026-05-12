import * as signalR from "@microsoft/signalr";
import { API_BASE_URL } from "../config.js";

function hubAbsoluteUrl(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  const base = (API_BASE_URL || "").replace(/\/$/, "");
  if (base) return `${base}${p}`;
  if (typeof window !== "undefined") {
    return `${window.location.origin}${p}`;
  }
  return p;
}

/**
 * Real-time discussion hub. Uses absolute URL so WebSocket + JWT work reliably behind Vite proxy.
 */
export function createDiscussionConnection(groupId, onReceiveMessage) {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("token");

  const url = hubAbsoluteUrl("/hubs/discussion");

  const connection = new signalR.HubConnectionBuilder()
    .withUrl(url, {
      accessTokenFactory: () => token || "",
      withCredentials: true,
      transport:
        signalR.HttpTransportType.WebSockets |
        signalR.HttpTransportType.ServerSentEvents |
        signalR.HttpTransportType.LongPolling,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000])
    .build();

  connection.on("ReceiveMessage", (message) => {
    onReceiveMessage(message);
  });

  const join = () =>
    connection.invoke("JoinGroupRoom", groupId).catch((err) => {
      console.warn("JoinGroupRoom failed:", err);
    });

  connection.onreconnected(() => {
    void join();
  });

  connection
    .start()
    .then(join)
    .catch((error) => {
      console.error("SignalR connection error:", error);
    });

  return connection;
}
