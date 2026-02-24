import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const createOrGetConversation = mutation({
  args: {
    user1: v.id("users"),
    user2: v.id("users"),
  },
  handler: async (ctx, args) => {
    const conversations = await ctx.db.query("conversations").collect();

    const existing = conversations.find((c) =>
      c.participants.includes(args.user1) &&
      c.participants.includes(args.user2)
    );

    if (existing) return existing._id;

    return await ctx.db.insert("conversations", {
      participants: [args.user1, args.user2],
      isGroup: false,
    });
  },
});

export const getUserConversations = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const conversations = await ctx.db.query("conversations").collect();

    const userConversations = conversations.filter((c) =>
      c.participants.includes(args.userId)
    );

    const result = [];

    for (const convo of userConversations) {
      const messages = await ctx.db
        .query("messages")
        .withIndex("by_conversation", (q) =>
          q.eq("conversationId", convo._id)
        )
        .collect();

      const sorted = messages.sort(
        (a, b) => b._creationTime - a._creationTime
      );

      const lastMessage = sorted[0] || null;

      const unreadCount = messages.filter(
        (m) =>
          m.senderId !== args.userId &&
          m.isSeen === false
      ).length;

      result.push({
        ...convo,
        lastMessage,
        unreadCount,
      });
    }

    return result;
  },
});

export const setTyping = mutation({
  args: {
    conversationId: v.id("conversations"),
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.conversationId, {
      typingUser: args.userId,
    });
  },
}); 