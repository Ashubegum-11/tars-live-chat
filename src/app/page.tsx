"use client";

import {
  SignInButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { useEffect, useState, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

/* ---------------- TIME FORMATTERS ---------------- */

function formatTime(timestamp: number) {
  const date = new Date(timestamp);
  const now = new Date();

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

function formatLastSeen(timestamp: number) {
  return "Last seen " + formatTime(timestamp);
}

/* ---------------- MAIN COMPONENT ---------------- */

export default function Home() {
  const { user } = useUser();

  const createOrUpdateUser = useMutation(api.users.createOrUpdateUser);
  const setOffline = useMutation(api.users.setOffline);
  const createOrGetConversation = useMutation(
    api.conversations.createOrGetConversation
  );

  const users = useQuery(api.users.getAllUsers);
  const currentUser = users?.find((x) => x.clerkId === user?.id);

  const conversations = useQuery(
    api.conversations.getUserConversations,
    currentUser ? { userId: currentUser._id } : "skip"
  );

  const [conversationId, setConversationId] = useState<any>(null);
  const [search, setSearch] = useState("");

  /* ---------------- SET ONLINE ---------------- */

  useEffect(() => {
    if (!user) return;

    createOrUpdateUser({
      clerkId: user.id,
      name: user.fullName || "No Name",
      email: user.primaryEmailAddress?.emailAddress || "",
      imageUrl: user.imageUrl,
    });
  }, [user]);

  /* ---------------- PRESENCE ---------------- */

  useEffect(() => {
    if (!user) return;

    const goOffline = () => {
      setOffline({ clerkId: user.id });
    };

    const goOnline = () => {
      createOrUpdateUser({
        clerkId: user.id,
        name: user.fullName || "No Name",
        email: user.primaryEmailAddress?.emailAddress || "",
        imageUrl: user.imageUrl,
      });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) goOffline();
      else goOnline();
    };

    const handleBeforeUnload = () => {
      goOffline();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [user]);

  /* ---------------- SEARCH ---------------- */

  const filteredUsers =
    users?.filter(
      (u) =>
        u.clerkId !== user?.id &&
        u.name.toLowerCase().includes(search.toLowerCase())
    ) || [];

  /* ---------------- UI RETURN ---------------- */

  return (
    <div className="h-screen flex bg-gray-100">
      {/* FULL SCREEN SIGN IN */}
      {!user ? (
        <div className="h-screen w-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-indigo-600">
          <div className="bg-white p-10 rounded-2xl shadow-2xl w-96 text-center">
            <h1 className="text-2xl font-bold mb-4 text-gray-800">
              Welcome to Tars Chat
            </h1>
            <p className="text-gray-500 mb-6">
              Connect and chat in real-time.
            </p>

            <SignInButton mode="modal">
              <button className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition">
                Sign In
              </button>
            </SignInButton>
          </div>
        </div>
      ) : (
        <>
          {/* SIDEBAR */}
          <div className="w-1/3 bg-white border-r shadow-sm flex flex-col">
            <div className="p-4">
              <div className="flex justify-between mb-4">
                <h1 className="font-bold text-xl">Messages</h1>
                <UserButton />
              </div>

              <input
                type="text"
                placeholder="Search users..."
                className="border p-2 w-full mb-4 rounded"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {filteredUsers.map((u: any) => (
                <div
                  key={u._id}
                  onClick={async () => {
                    if (!currentUser) return;

                    const convId =
                      await createOrGetConversation({
                        user1: currentUser._id,
                        user2: u._id,
                      });

                    setConversationId(convId);
                  }}
                  className="p-3 rounded-xl mb-2 cursor-pointer hover:bg-gray-100 transition"
                >
                  <div className="font-medium">{u.name}</div>

                  {u.isOnline ? (
                    <div className="text-xs text-green-600">Online</div>
                  ) : (
                    <div className="text-xs text-gray-400">
                      Last seen{" "}
                      {new Date(u.lastSeen).toLocaleTimeString()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* CHAT AREA */}
          <div className="flex-1 p-4">
            {conversationId ? (
              <ChatWindow
                conversationId={conversationId}
                currentUser={currentUser}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                Select a conversation to start chatting.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- CHAT WINDOW ---------------- */

function ChatWindow({ conversationId, currentUser }: any) {
  const messages = useQuery(api.messages.getMessages, {
    conversationId,
  });

  const sendMessage = useMutation(api.messages.sendMessage);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim()) return;

    await sendMessage({
      conversationId,
      senderId: currentUser._id,
      content: text,
    });

    setText("");
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm p-4">
      <div className="flex-1 overflow-y-auto mb-4 space-y-2">
        {messages?.map((msg: any) => (
          <div
            key={msg._id}
            className={`px-4 py-2 rounded-2xl max-w-xs text-sm shadow ${
              msg.senderId === currentUser._id
                ? "bg-blue-600 text-white self-end"
                : "bg-gray-200 text-gray-800"
            }`}
          >
            <p>{msg.content}</p>
            <p className="text-xs opacity-70 mt-1">
              {formatTime(msg._creationTime)}
            </p>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      <div className="flex gap-2 mt-2 border-t pt-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="flex-1 border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Type message..."
        />
        <button
          onClick={handleSend}
          className="bg-blue-600 text-white px-6 rounded-full hover:bg-blue-700 transition"
        >
          Send
        </button>
      </div>
    </div>
  );
}