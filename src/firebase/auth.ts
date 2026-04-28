import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';

export async function signUp(
  email: string, 
  password: string, 
  name: string, 
  role: 'admin' | 'coordinator' | 'volunteer' = 'volunteer',
  extraProfile: any = {}
) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  
  // Bootstrap admin role for the developer
  const finalRole = email === 'sohampalkar059@gmail.com' ? 'admin' : role;
  const status = email === 'sohampalkar059@gmail.com' || finalRole === 'admin' ? 'approved' : 'pending';

  // Create user profile in Firestore
  await setDoc(doc(db, 'users', user.uid), {
    name,
    email,
    role: finalRole,
    status,
    tasksCompleted: 0,
    availability: 'available',
    ...extraProfile,
    createdAt: serverTimestamp()
  });

  return user;
}

export async function signIn(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signOut() {
  return firebaseSignOut(auth);
}

export { onAuthStateChanged };
export type { FirebaseUser };
