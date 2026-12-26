"use client";

import {
  SignInButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { useEffect, useState, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";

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

  const [conversationId, setConversationId] = useState<Id<"conversations"> | null>(null);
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
  }, [user, createOrUpdateUser]);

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

    // Check in regularly so the server knows this app is still open
    const heartbeat = setInterval(() => {
      if (!document.hidden) goOnline();
    }, 20_000);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      goOffline(); // covers logging out
    };
  }, [user, createOrUpdateUser, setOffline]);

  /* ---------------- SEARCH ---------------- */

  const filteredUsers =
    users?.filter(
      (u) =>
        u.clerkId !== user?.id &&
        u.name.toLowerCase().includes(search.toLowerCase())
    ) || [];

  const conversationWith = (otherId: Id<"users">) =>
    conversations?.find((c) => c.participants.includes(otherId));

  const activeConversation = conversations?.find((c) => c._id === conversationId);
  const otherUser = users?.find(
    (u) =>
      u._id !== currentUser?._id &&
      activeConversation?.participants.includes(u._id)
  );
  const isOtherTyping =
    !!otherUser?.isOnline && activeConversation?.typingUser === otherUser._id;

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
          <div
            className={`${
              conversationId ? "hidden md:flex" : "flex"
            } w-full md:w-1/3 bg-white border-r shadow-sm flex-col overflow-y-auto`}
          >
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

              {filteredUsers.map((u) => (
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
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{u.name}</span>
                    {!!conversationWith(u._id)?.unreadCount && (
                      <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
                        {conversationWith(u._id)?.unreadCount}
                      </span>
                    )}
                  </div>

                  {u.isOnline ? (
                    <div className="text-xs text-green-600">Online</div>
                  ) : (
                    <div className="text-xs text-gray-400">
                      {formatLastSeen(u.lastSeen)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* CHAT AREA */}
          <div
            className={`${
              conversationId ? "flex" : "hidden md:flex"
            } flex-1 min-w-0 flex-col p-4`}
          >
            {conversationId && currentUser ? (
              <>
                <button
                  onClick={() => setConversationId(null)}
                  className="md:hidden self-start mb-2 text-blue-600"
                >
                  ← Back
                </button>
                <div className="flex-1 min-h-0">
                  <ChatWindow
                    key={conversationId}
                    conversationId={conversationId}
                    currentUser={currentUser}
                    typingName={isOtherTyping ? otherUser.name : null}
                  />
                </div>
              </>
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

function ChatWindow({
  conversationId,
  currentUser,
  typingName,
}: {
  conversationId: Id<"conversations">;
  currentUser: Doc<"users">;
  typingName: string | null;
}) {
  const messages = useQuery(api.messages.getMessages, {
    conversationId,
  });

  const sendMessage = useMutation(api.messages.sendMessage);

  const markAsSeen = useMutation(api.messages.markAsSeen);
  const setTyping = useMutation(api.conversations.setTyping);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [text, setText] = useState("");

  // Mark incoming messages as read while this chat is on screen
  useEffect(() => {
    const markRead = () => {
      if (!document.hidden) {
        markAsSeen({ conversationId, userId: currentUser._id });
      }
    };
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [messages, conversationId, currentUser._id, markAsSeen]);

  const updateTyping = (isTyping: boolean) => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = isTyping
      ? setTimeout(() => updateTyping(false), 2000)
      : null;
    setTyping({ conversationId, userId: currentUser._id, isTyping });
  };

  // Clear the indicator when leaving the chat
  useEffect(() => {
    return () => {
      if (typingTimer.current) {
        clearTimeout(typingTimer.current);
        setTyping({ conversationId, userId: currentUser._id, isTyping: false });
      }
    };
  }, [conversationId, currentUser._id, setTyping]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingName]);

  const handleSend = async () => {
    if (!text.trim()) return;

    await sendMessage({
      conversationId,
      senderId: currentUser._id,
      content: text,
    });

    updateTyping(false);
    setText("");
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm p-4">
      <div className="flex-1 overflow-y-auto mb-4 space-y-2">
        {messages?.map((msg) => (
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

        {typingName && (
          <p className="text-xs text-gray-400 italic">{typingName} is typing...</p>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="flex gap-2 mt-2 border-t pt-3">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            updateTyping(e.target.value.length > 0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) handleSend();
          }}
          className="flex-1 min-w-0 border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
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