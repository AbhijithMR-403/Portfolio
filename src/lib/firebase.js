import { initializeApp } from 'firebase/app'
import { getAnalytics, isSupported } from 'firebase/analytics'

// These values identify the project to Firebase. They are public, not secrets.
const firebaseConfig = {
  apiKey: 'AIzaSyCWeDLqenrxV5H0chBf9YgMv--DmiJeWb8',
  authDomain: 'abhijith-folio.firebaseapp.com',
  projectId: 'abhijith-folio',
  storageBucket: 'abhijith-folio.firebasestorage.app',
  messagingSenderId: '874589836227',
  appId: '1:874589836227:web:fcc1e50da3d8ec9a00e376',
  measurementId: 'G-P8F0Y5MRV7',
}

const app = initializeApp(firebaseConfig)

// Some browsers block the storage Analytics needs, so check before starting it.
isSupported()
  .then((ok) => { if (ok) getAnalytics(app) })
  .catch(() => {})
