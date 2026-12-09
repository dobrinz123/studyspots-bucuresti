import { defineApp } from "convex/server";
import auth from "@convex-dev/auth/convex.config.js";
import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import authUsername from "@convex-dev/auth/components/username/convex.config.js";

// Autentificare cu username + parola (inainte era passkey / Windows Hello).
const app = defineApp();
app.use(auth);
app.use(authPassword);
app.use(authUsername);
export default app;
