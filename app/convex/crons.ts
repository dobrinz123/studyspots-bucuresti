import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// plasa de siguranta pentru check-in-urile a caror functie programata (expire) nu a rulat
crons.interval("inchide check-in-urile expirate", { minutes: 10 }, internal.checkins.sweepExpired, {});

export default crons;
