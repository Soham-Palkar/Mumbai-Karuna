importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

// These should be replaced with actual values or injected during build
firebase.initializeApp({
  apiKey: "AIzaSyABCAo97ond-4biwFXcNHQSUwTm0ZTjdGE",
  authDomain: "venuflow.firebaseapp.com",
  projectId: "venuflow",
  storageBucket: "venuflow.firebasestorage.app",
  messagingSenderId: "616233344901",
  appId: "1:616233344901:web:c3990afa2b6b9d9579eeec",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo192.png',
    badge: '/badge.png',
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
