import { pgTable, text, timestamp, boolean, integer, pgEnum, unique } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

// Post type enum
export const postTypeEnum = pgEnum("post_type", ["story", "ask", "show", "job"]);

// Posts table
export const posts = pgTable("posts", {
  id: text("id").primaryKey(),
  type: postTypeEnum("type").notNull(),
  title: text("title").notNull(),
  url: text("url"),
  text: text("text"), // For Ask HN, Show HN posts
  authorId: text("author_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  points: integer("points").default(0).notNull(),
  commentCount: integer("comment_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  dead: boolean("dead").default(false).notNull(),
  deleted: boolean("deleted").default(false).notNull(),
  flagged: boolean("flagged").default(false).notNull(),
});

// Comments table - define first without self-reference
export const comments = pgTable("comments", {
  id: text("id").primaryKey(),
  postId: text("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  parentId: text("parent_id"), // Self-reference - FK constraint added via migration
  authorId: text("author_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  points: integer("points").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  dead: boolean("dead").default(false).notNull(),
  deleted: boolean("deleted").default(false).notNull(),
});

// Votes table
export const votes = pgTable("votes", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  postId: text("post_id").references(() => posts.id, { onDelete: "cascade" }),
  commentId: text("comment_id").references(() => comments.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  // Ensure one vote per user per post (when postId is not null)
  // Note: Partial unique indexes will be added via migration for better PostgreSQL support
  userPostUnique: unique("user_post_unique").on(table.userId, table.postId),
  // Ensure one vote per user per comment (when commentId is not null)
  userCommentUnique: unique("user_comment_unique").on(table.userId, table.commentId),
}));

