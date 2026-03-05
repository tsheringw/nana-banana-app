import serverless from "serverless-http";
import app from "../../src/server/app.js";
import { seedAdmin } from "../../src/server/firebase.js";

// Ensure admin is seeded
seedAdmin();

export const handler = serverless(app);
