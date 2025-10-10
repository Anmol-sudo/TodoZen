import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyAGq9xYRRKn0oh0FpB3EN5Imj_cfUr8ppk",
  authDomain: "todozen-android-app.firebaseapp.com",
  projectId: "todozen-android-app",
  storageBucket: "todozen-android-app.firebasestorage.app",
  messagingSenderId: "993681648167",
  appId: "1:993681648167:web:c38071fb8df4d278c6bc02",
  measurementId: "G-8D9KWENQX8"
};

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});
const db = getFirestore(app);

// Initialize Analytics only if it's supported
isSupported().then(yes => yes ? getAnalytics(app) : null);

export { auth, db };
