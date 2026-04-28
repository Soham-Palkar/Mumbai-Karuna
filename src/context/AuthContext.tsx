import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, FirebaseUser } from '../firebase/auth';
import { auth, db } from '../firebase/config';
import { doc, onSnapshot } from 'firebase/firestore';

interface UserProfile {
  name: string;
  email: string;
  role: 'admin' | 'coordinator' | 'volunteer';
  status: 'pending' | 'approved' | 'rejected';
  phone?: string;
  skills?: string[];
  areas?: string[];
  hoursPerWeek?: number;
  availability?: 'available' | 'busy' | 'offline';
  tasksCompleted?: number;
  bio?: string;
  createdAt: any;
}

interface AuthContextType {
  user: FirebaseUser | null;
  role: 'admin' | 'coordinator' | 'volunteer' | null;
  status: 'pending' | 'approved' | 'rejected' | null;
  profile: UserProfile | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  status: null,
  profile: null,
  loading: true,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [role, setRole] = useState<'admin' | 'coordinator' | 'volunteer' | null>(null);
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const unsubscribe = onSnapshot(doc(db, 'users', firebaseUser.uid), 
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as UserProfile;
              // Developer email override for admin role and approved status
              if (firebaseUser.email === 'sohampalkar059@gmail.com') {
                data.role = 'admin';
                data.status = 'approved';
              }
              
              // Set default status for legacy users
              if (!data.status) data.status = 'approved';

              setProfile(data);
              setRole(data.role);
              setStatus(data.status);
            } else {
              // Default for new users if profile doesn't exist yet
              const defaultRole = firebaseUser.email === 'sohampalkar059@gmail.com' ? 'admin' : 'volunteer';
              const defaultStatus = firebaseUser.email === 'sohampalkar059@gmail.com' ? 'approved' : 'pending';
              setRole(defaultRole);
              setStatus(defaultStatus);
            }
            setLoading(false);
          },
          (error) => {
            console.error("Error fetching profile:", error);
            setLoading(false);
          }
        );
        return unsubscribe;
      } else {
        setUser(null);
        setRole(null);
        setStatus(null);
        setProfile(null);
        setLoading(false);
      }
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, role, status, profile, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
