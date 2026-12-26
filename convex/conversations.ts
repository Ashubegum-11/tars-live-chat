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
    userId: v.id("users"),
    isTyping: v.boolean(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) return;

    // Only the person who is shown as typing can clear the indicator
    if (!args.isTyping && conversation.typingUser !== args.userId) return;

    await ctx.db.patch(args.conversationId, {
      typingUser: args.isTyping ? args.userId : undefined,
    });
  },
}); 