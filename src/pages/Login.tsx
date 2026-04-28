import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signIn } from '../firebase/auth';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, UserPlus, AlertCircle, ArrowRight } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await signIn(email, password);
      navigate('/');
    } catch (err: any) {
      if (err.code === 'auth/network-request-failed') {
        setError('Network Error: The connection to Firebase was blocked. If you are in a preview iframe, please try opening the app in a new browser tab.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Authentication Provider Disabled: Please enable "Email/Password" in your Firebase Console under Authentication > Sign-in method.');
      } else {
        setError(err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-background-secondary)] p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card w-full max-w-md shadow-xl p-8"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[var(--color-accent-light)] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <LogIn className="w-8 h-8 text-[var(--color-accent)]" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
          <p className="text-[var(--color-text-secondary)] text-sm mt-1">Sign in to coordinate community needs</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[var(--color-background-tertiary)] rounded-lg px-4 py-2.5 text-sm flat-border focus:outline-none focus:border-[var(--color-accent)] transition-colors"
              placeholder="you@domain.com"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[var(--color-background-tertiary)] rounded-lg px-4 py-2.5 text-sm flat-border focus:outline-none focus:border-[var(--color-accent)] transition-colors"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--color-danger-light)] text-[var(--color-danger)] text-xs font-medium">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          <button
            disabled={loading}
            type="submit"
            className="btn-primary w-full py-3 mt-4 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-[var(--color-border-tertiary)]">
          <div className="bg-[var(--color-background-tertiary)] p-4 rounded-xl">
            <p className="text-xs font-bold text-[var(--color-text-secondary)] mb-3 uppercase tracking-wider">New to the network?</p>
            <Link
              to="/register"
              className="flex items-center justify-between group p-3 bg-white rounded-xl flat-border hover:border-[var(--color-accent)] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <UserPlus className="w-4 h-4" />
                </div>
                <span className="text-sm font-bold">Apply as Volunteer</span>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-[var(--color-accent)] group-hover:translate-x-1 transition-all" />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
