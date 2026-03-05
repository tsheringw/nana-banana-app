import admin from "firebase-admin";

const projectId = process.env.FIREBASE_PROJECT_ID || "khurupro-c8a51";
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!admin.apps.length) {
  if (clientEmail && privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  } else {
    // Fallback for local development if using ADC or if keys are missing
    // In this environment, we should probably warn if they are missing
    console.warn("Firebase Admin credentials missing. Using default credentials if available.");
    admin.initializeApp({
      projectId,
    });
  }
}

export const db = admin.firestore();
export const auth = admin.auth();
