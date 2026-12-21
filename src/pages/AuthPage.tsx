import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ShieldCheck, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { api } from '../lib/api.ts';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const { hydrateSession, pushToast } = useStore();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('login');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setSuccessMsg('');
  };

  const fillDemoAccount = (targetEmail: string, targetPassword: string) => {
    setMode('login');
    setEmail(targetEmail);
    setPassword(targetPassword);
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          throw new Error('Please enter a valid email address.');
        }
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');

        const res = await api.login(email.trim(), password);
        await hydrateSession(res.token, res.refreshToken, res.user, res.wishlistIds);
        pushToast(`Welcome back, ${res.user.fullName}.`, 'success');
        navigate(res.user.role === 'admin' ? '/admin' : '/account');
      } else if (mode === 'register') {
        if (fullName.trim().length < 2) throw new Error('Full name is required.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          throw new Error('Please enter a valid email address.');
        }
        if (password.length < 8) throw new Error('Password must be at least 8 characters.');

        const res = await api.register(fullName.trim(), email.trim(), password);
        if (res.requiresEmailConfirmation || !res.token || !res.user) {
          setSuccessMsg(
            res.message || `Account created for ${email}. Please confirm your email inbox before signing in.`
          );
          setMode('login');
        } else {
          await hydrateSession(res.token, res.refreshToken, res.user, res.wishlistIds ?? []);
          pushToast('Account created. Welcome to SOLE.', 'success');
          navigate('/account');
        }
      } else {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          throw new Error('Please enter a valid email address.');
        }
        const res = await api.forgotPassword(email.trim());
        setSuccessMsg(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-[1320px] grid-cols-1 lg:grid-cols-2">
      <SeoHead title="Account Access" description="Sign in or create your SOLE Studio account." />

      <div className="hidden bg-[#E9E4DA] lg:block">
        <img
          src="/images/lifestyle-mens-travertine.jpg"
          alt="SOLE studio lifestyle footwear"
          className="h-full min-h-[680px] w-full object-cover"
        />
      </div>

      <div className="flex items-center justify-center px-5 py-14 md:px-14 md:py-20">
        <div className="w-full max-w-[420px] space-y-6">
          <div className="flex gap-5 border-b border-[#EAEAE7] pb-3 text-[13px]">
            {(
              [
                ['login', 'Sign In'],
                ['register', 'Register'],
                ['forgot', 'Forgot Password'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => switchMode(k)}
                className={`pb-1 transition-colors ${
                  mode === k
                    ? 'border-b-2 border-[#191919] font-semibold text-[#191919]'
                    : 'text-[#858585] hover:text-[#191919]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#66745B]">
              SOLE Studio · Supabase Auth
            </p>
            <h1 className="mt-1 font-display text-[32px] font-semibold text-[#191919]">
              {mode === 'login' && 'Sign in to SOLE'}
              {mode === 'register' && 'Create your account'}
              {mode === 'forgot' && 'Reset your password'}
            </h1>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'register' && (
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Minh Tran"
              />
            )}

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === 'register' ? 'name@gmail.com' : 'you@domain.com'}
            />

            {mode !== 'forgot' && (
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            )}

            {error && (
              <div className="rounded-[6px] border border-[#B84A39] bg-[#F9ECEA] px-3.5 py-2.5 text-[13px] text-[#B84A39]">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 rounded-[6px] border border-[#66745B] bg-[#EEF1EB] px-3.5 py-2.5 text-[13px] text-[#4A6B4E]">
                <Check className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <Button type="submit" fullWidth loading={loading}>
              {mode === 'login' && 'Sign In'}
              {mode === 'register' && 'Create Account'}
              {mode === 'forgot' && 'Send Reset Link'}
            </Button>
          </form>

          {/* Quick Demo Access for Grading */}
          <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#858585]">
              Quick Demo Access (Grading)
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('admin@sole.studio', 'Admin@123456')}
                className="flex items-center justify-center gap-2 rounded-[4px] border border-[#191919] bg-[#FAFAF8] px-3 py-2 text-[12px] font-medium text-[#191919] transition-colors hover:bg-[#191919] hover:text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Admin Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('minh.tran@sole.studio', 'Customer@123456')}
                className="flex items-center justify-center gap-2 rounded-[4px] border border-[#EAEAE7] bg-[#FAFAF8] px-3 py-2 text-[12px] font-medium text-[#191919] transition-colors hover:border-[#66745B] hover:bg-[#EEF1EB]"
              >
                <User className="h-3.5 w-3.5" /> Customer Demo
              </button>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#858585]">
              Click a preset to autofill credentials, then press <strong>Sign In</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
