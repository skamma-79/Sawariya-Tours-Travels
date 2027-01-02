import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { updatePageMeta } from '../utils/seo';

export default function AuthPage({ initialMode = 'login' }) {
  const { user, isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    updatePageMeta({
      title: `${mode === 'register' ? 'Create Account' : 'Sign In'} | Sawariya Tours and Travels`,
      description: 'Sign in or create a customer account to track bookings, quotations, and trip feedback with Sawariya Tours and Travels.',
      canonicalPath: mode === 'register' ? '/register' : '/login',
      robots: 'noindex, follow'
    });
  }, [mode]);

  const redirectTo = searchParams.get('redirect') || location.state?.from || '/my-bookings';

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'admin' && !searchParams.get('redirect') ? '/admin' : redirectTo, { replace: true });
    }
  }, [isAuthenticated, user, navigate, redirectTo, searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const authedUser = mode === 'register'
        ? await register({ name, email, phone: phone || undefined, password })
        : await login({ email, password });

      const dest = authedUser.role === 'admin' && !searchParams.get('redirect') ? '/admin' : redirectTo;
      navigate(dest, { replace: true });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Authentication failed. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 480 }}>
        <div className="card">
          <div className="card-body" style={{ padding: '2rem' }}>
            <span className="section-kicker">— &nbsp; GUEST PORTAL</span>
            <h1 style={{ marginTop: 4 }}>{mode === 'register' ? 'Create Customer Account' : 'Sign In to My Bookings'}</h1>
            <p className="muted" style={{ fontSize: '0.88rem', marginBottom: '1.25rem' }}>
              {mode === 'register'
                ? 'Register to create online bookings, view server-verified pricing, and manage reservations.'
                : 'Access your bookings, live confirmation status, and shortlist.'}
            </p>

            <div className="segmented-control" style={{ width: '100%', marginBottom: '1.25rem' }} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={mode === 'login' ? 'selected' : ''}
                style={{ flex: 1 }}
                onClick={() => { setMode('login'); setError(''); }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={mode === 'register' ? 'selected' : ''}
                style={{ flex: 1 }}
                onClick={() => { setMode('register'); setError(''); }}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="api-state-box is-error" role="alert" style={{ marginBottom: '1rem', padding: '0.75rem 1rem' }}>
                <div className="api-state-copy">
                  <p style={{ margin: 0 }}>{error}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <>
                  <div className="form-group">
                    <label className="label" htmlFor="auth-name"><User size={13} /> Full Name</label>
                    <input
                      id="auth-name"
                      required
                      minLength={2}
                      className="input"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="label" htmlFor="auth-phone"><Phone size={13} /> Phone / WhatsApp (Optional)</label>
                    <input
                      id="auth-phone"
                      type="tel"
                      className="input"
                      placeholder="+91 98XXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="label" htmlFor="auth-email"><Mail size={13} /> Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="label" htmlFor="auth-password"><Lock size={13} /> Password</label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  className="input"
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={submitting}>
                {submitting
                  ? 'Please wait…'
                  : mode === 'register'
                    ? <>Create Account <ArrowRight size={15} /></>
                    : <>Sign In <ArrowRight size={15} /></>}
              </button>
            </form>

            <p className="muted" style={{ fontSize: '0.78rem', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} /> Protected by JWT session security.{' '}
              <Link to="/policies/privacy" style={{ textDecoration: 'underline' }}>Privacy Policy</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
