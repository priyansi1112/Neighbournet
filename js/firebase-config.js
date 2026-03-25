/* ══════════════════════════════════════════════════════════
   Firebase Configuration
   ══════════════════════════════════════════════════════════
   
   HOW TO SET UP:
   1. Go to https://console.firebase.google.com
   2. Create a new project (or use an existing one)
   3. Add a Web App in Project Settings
   4. Copy your config object and replace the placeholder below
   5. Enable Authentication → Sign-in method → Google + Email/Password
   6. Create a Firestore Database in test mode
   ══════════════════════════════════════════════════════════ */

// ── Firebase configuration object ──
// REPLACE these values with your actual Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyDWrsoHz5vVDePObjTf3ezv-BRW3gKFGh0",
  authDomain: "neighbournet-e865f.firebaseapp.com",
  projectId: "neighbournet-e865f",
  storageBucket: "neighbournet-e865f.firebasestorage.app",
  messagingSenderId: "352757643693",
  appId: "1:352757643693:web:e18df56ce2560d60860924"
};

// ── Initialize Firebase ──
firebase.initializeApp(firebaseConfig);

// ── Export references for other modules ──
const auth = firebase.auth();
const db = firebase.firestore();

// Enable offline persistence for Firestore (optional but nice)
db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.warn('Firestore persistence failed: multiple tabs open');
  } else if (err.code === 'unimplemented') {
    console.warn('Firestore persistence not supported in this browser');
  }
});

console.log('🔥 Firebase initialized');
