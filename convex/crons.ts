import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "mark stale users offline",
  { seconds: 30 },
  internal.users.markStaleOffline
);

export default crons;
