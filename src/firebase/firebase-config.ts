// Import the functions you need from the SDKs you need
import { getFirestore } from "@firebase/firestore";
import { getAuth } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import { firebaseConfigFor } from './firebase-projects';


// Initialize Firebase
const app = initializeApp(firebaseConfigFor(import.meta.env.VITE_FIREBASE_DATABASE));
export const auth = getAuth(app);

export const db = getFirestore(app, import.meta.env.VITE_FIREBASE_DATABASE);
