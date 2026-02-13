import admin from "firebase-admin";
import { getStorage } from "firebase-admin/storage";
import path from "path";

const serviceAccount = path.resolve(__dirname, "../config/firebase-service-account.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: "comu-1a3ac.firebasestorage.app",
});

const bucket = admin.storage().bucket();

export { bucket };
