import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB5LD0XpuhnEBlUjrBj0tWTQiu-fGYF03s",
  authDomain: "my-map-app-adfe8.firebaseapp.com",
  projectId: "my-map-app-adfe8",
  storageBucket: "my-map-app-adfe8.firebasestorage.app",
  messagingSenderId: "194651296034",
  appId: "1:194651296034:web:52390719602cac0f4f557b",
  measurementId: "G-VEJKCQ97WC"
};
// Check if Firebase config is properly set
const isConfigValid = () => {
  const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];
  const missingKeys = requiredKeys.filter(key => {
    const value = firebaseConfig[key];
    return !value || value.startsWith('YOUR_');
  });
  
  if (missingKeys.length > 0) {
    console.error('Firebase config missing or invalid keys:', missingKeys);
    console.error('Please update your .env file with valid Firebase credentials.');
    return false;
  }
  return true;
};

export const isFirebaseConfigured = isConfigValid();

let app = null;
let auth = null;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    console.log('Firebase initialized successfully');
  } catch (error) {
    console.error('Firebase initialization error:', error);
  }
} else {
  console.warn('Firebase not configured. Authentication features will be disabled.');
}

export { auth };
