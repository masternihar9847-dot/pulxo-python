import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getDatabase } from "firebase/database";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAj_B_QgC_ZRs7hbRMfVWVYKGJKF_rNtaI",
    authDomain: "sergio-ramos-e022b.firebaseapp.com",
    databaseURL: "https://sergio-ramos-e022b-default-rtdb.firebaseio.com",
    projectId: "sergio-ramos-e022b",
    storageBucket: "sergio-ramos-e022b.firebasestorage.app",
    messagingSenderId: "133180349396",
    appId: "1:133180349396:web:e23e28e3709f82d6bfd441",
    measurementId: "G-TS0NE59NCS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
const db = getDatabase(app);
const auth = getAuth(app);

// Initialize the Gemini Developer API backend service
const ai = getAI(app, { backend: new GoogleAIBackend() });

// Create a `GenerativeModel` instance
// Using gemini-3-flash-preview (Released Dec 2025) for absolute latest logic
const aiModel = getGenerativeModel(ai, { model: "gemini-3-flash-preview" });

export { app, analytics, db, auth, ai, aiModel };
