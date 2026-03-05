import admin from "firebase-admin";

// Firebase Admin Initialization
let projectId = process.env.FIREBASE_PROJECT_ID || "khurupro-c8a51";
let clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

// Handle JSON-based configuration
if (serviceAccountJson) {
  try {
    const credentials = JSON.parse(serviceAccountJson);
    if (credentials.private_key) privateKey = credentials.private_key;
    if (credentials.client_email) clientEmail = credentials.client_email;
    if (credentials.project_id) projectId = credentials.project_id;
    console.log("Loaded credentials from FIREBASE_SERVICE_ACCOUNT_JSON for project:", projectId);
  } catch (e) {
    console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON. Ensure it is a valid JSON string.");
  }
} else if (privateKey && privateKey.trim().startsWith('{')) {
  try {
    const credentials = JSON.parse(privateKey);
    if (credentials.private_key) privateKey = credentials.private_key;
    if (credentials.client_email) clientEmail = credentials.client_email;
    if (credentials.project_id) projectId = credentials.project_id;
    console.log("Loaded credentials from JSON in FIREBASE_PRIVATE_KEY field for project:", projectId);
  } catch (e) {
    // Not valid JSON, continue with original string
  }
}

if (privateKey) {
  // 1. Remove wrapping quotes if present
  privateKey = privateKey.trim().replace(/^["']|["']$/g, '');
  
  // 2. Replace literal \n with actual newlines
  privateKey = privateKey.replace(/\\n/g, '\n');
  
  // 3. Clean up any accidental double newlines or spaces at ends of lines
  privateKey = privateKey.split('\n').map(line => line.trim()).join('\n');
  
  // 4. Ensure it has the correct PEM headers
  if (privateKey && !privateKey.includes('-----BEGIN PRIVATE KEY-----')) {
    privateKey = `-----BEGIN PRIVATE KEY-----\n${privateKey}\n-----END PRIVATE KEY-----`;
  }
}

if (!admin.apps.length) {
  if (clientEmail && privateKey) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
      console.log("Firebase Admin initialized with service account");
    } catch (error) {
      console.error("Failed to initialize Firebase Admin with certificate:", error);
      // Fallback to project ID only (might work if in GCP environment)
      admin.initializeApp({ projectId });
    }
  } else {
    console.warn("Firebase Admin credentials missing. Using project ID only.");
    admin.initializeApp({ projectId });
  }
}

export const db = admin.firestore();

// Helper to seed initial admin user if not exists
export async function seedAdmin() {
  try {
    const usersRef = db.collection("users");
    const adminDoc = await usersRef.doc("admin").get();
    if (!adminDoc.exists) {
      await usersRef.doc("admin").set({
        username: "admin",
        password: "admin123",
        role: "admin"
      });
      await usersRef.doc("pointer").set({
        username: "pointer",
        password: "pointer123",
        role: "pointer"
      });
      console.log("Seeded initial users to Firestore");
    }
  } catch (err: any) {
    if (err.code === 7 || err.message?.includes("PERMISSION_DENIED")) {
      console.error("CRITICAL: Firestore Permission Denied. Please ensure your Service Account has 'Cloud Datastore User' or 'Firebase Firestore API' roles.");
    } else {
      console.error("Failed to seed admin user:", err);
    }
  }
}
