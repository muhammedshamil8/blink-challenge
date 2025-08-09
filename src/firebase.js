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
    apiKey: "AIzaSyC1H35TkwHVsdAO0JxRM5dCyO4mmwaWBl8",
    authDomain: "blinkoff-7ba7e.firebaseapp.com",
    projectId: "blinkoff-7ba7e",
    storageBucket: "blinkoff-7ba7e.firebasestorage.app",
    messagingSenderId: "1080382625485",
    appId: "1:1080382625485:web:a4f12ec4587292ee64fb84",
    measurementId: "G-MWQ9BXWX3Z"
};


// initialize
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Save score
export async function saveScore(name, seconds) {
    const col = collection(db, "leaderboard");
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
        collection(db, "leaderboard"),
        orderBy("seconds", "desc"),
        limit(limitN)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export default db;
