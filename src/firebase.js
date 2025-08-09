// src/firebase.js
import { initializeApp } from "firebase/app";
import {
    getFirestore,
    collection,
    addDoc,
    query,
    orderBy,
    limit,
    getDocs,
    serverTimestamp,
} from "firebase/firestore";

const firebaseConfig = {
    apiKey: "<YOUR_API_KEY>",
    authDomain: "<YOUR_AUTH_DOMAIN>",
    projectId: "<YOUR_PROJECT_ID>",
    storageBucket: "<YOUR_STORAGE_BUCKET>",
    messagingSenderId: "<YOUR_MSG_SENDER_ID>",
    appId: "<YOUR_APP_ID>"
};

// initialize
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Save score
export async function saveScore(name, seconds) {
    const col = collection(db, "blink_leaderboard");
    const docRef = await addDoc(col, {
        name,
        seconds,
        createdAt: serverTimestamp()
    });
    return docRef.id;
}

// Get top N
export async function getTopScores(limitN = 10) {
    const q = query(
        collection(db, "blink_leaderboard"),
        orderBy("seconds", "desc"),
        limit(limitN)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export default db;
