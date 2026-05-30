import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Lock, Mail, LogIn } from 'lucide-react';
import { authAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

type Role = 'doctor' | 'patient' | 'admin';

const ROLES: { id: Role; label: string; email: string; icon: string; color: string; bg: string }[] = [
  { id: 'doctor',  label: 'Doctor',  email: 'dr.sharma@aiims.edu',    icon: '🩺', color: '#003D9B', bg: '#DAE2FF' },
  { id: 'patient', label: 'Patient', email: 'pavan.kumar@gmail.com',       icon: '👤', color: '#006C47', bg: '#CCFADF' },
  { id: 'admin',   label: 'Admin',   email: 'admin@clinicalmind.io',   icon: '🛡️', color: '#774B81', bg: '#F5BFFE' },
];

const PIPELINE_STEPS = ['Tokenize', 'BioBERT', 'NER', 'Summarize', 'Explain'];

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [role, setRole] = useState<Role>('doctor');
  const [email, setEmail] = useState('dr.sharma@aiims.edu');
  const [password, setPassword] = useState('ClinicalMind2024');
  const [loading, setLoading] = useState(false);

  const handleRoleSelect = (r: typeof ROLES[0]) => {
    setRole(r.id);
    setEmail(r.email);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const authData = await authAPI.login({ email, password });
      const meRes = await import('@/lib/api').then(m => m.default.get('/api/v1/auth/me'));
      setUser(meRes.data);
      toast.success(`Welcome back, ${meRes.data.name.split(' ')[0]}!`);
      router.push('/dashboard');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Login failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>ClinicalMind — Sign In</title>
        <meta name="description" content="Multilingual NLP Framework for Healthcare" />
      </Head>

      <div className="min-h-screen flex">
        {/* Left — Brand Panel */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          className="hidden lg:flex flex-1 flex-col items-center justify-center p-16 relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #051A3E 0%, #003D9B 40%, #1565C0 70%, #006C47 100%)' }}
        >
          {/* Grid background */}
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />

          {/* Decorative blobs */}
          <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, white, transparent)' }} />
          <div className="absolute -bottom-12 -right-12 w-64 h-64 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #82F9BE, transparent)' }} />

          <div className="relative z-10 text-center max-w-lg">
            {/* Logo */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center justify-center w-20 h-20 rounded-3xl mb-8"
              style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(12px)' }}
            >
              <span style={{ fontSize: 40 }}>🧠</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="font-headline font-black text-white text-5xl tracking-tight mb-4"
            >
              Clinical Mind     Developed by Prateek Vasnik
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-white/60 text-base leading-relaxed mb-12"
            >
              Multilingual NLP Framework for Healthcare<br />
              Text Analysis
            </motion.p>

            {/* Feature badges */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="grid grid-cols-3 gap-4 mb-12"
            >
              {[
                { icon: '🤖', label: 'BioBERT + mBERT' },
                { icon: '🌐', label: '12 Languages' },
                { icon: '🔒', label: 'HIPAA Compliant' },
              ].map((f) => (
                <div key={f.label} className="flex flex-col items-center gap-2 text-white/50 text-xs">
                  <span style={{ fontSize: 24 }}>{f.icon}</span>
                  {f.label}
                </div>
              ))}
            </motion.div>

            {/* Pipeline steps */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex items-center justify-center gap-2 flex-wrap"
            >
              {PIPELINE_STEPS.map((step, i) => (
                <div key={step} className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-full text-xs font-semibold text-white/70"
                    style={{ background: 'rgba(255,255,255,0.08)' }}>
                    {step}
                  </span>
                  {i < PIPELINE_STEPS.length - 1 && (
                    <span className="text-white/20 text-xs">→</span>
                  )}
                </div>
              ))}
            </motion.div>
          </div>
        </motion.div>

        {/* Right — Login Form */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col items-center justify-center bg-white p-12"
          style={{ width: '100%', maxWidth: 480, minWidth: 360 }}
        >
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <h2 className="font-headline font-extrabold text-on-surface text-2xl mb-1">
                Welcome back
              </h2>
              <p className="text-on-surface-variant text-sm">
                Sign in to access the clinical intelligence platform.
              </p>
            </div>

            {/* Role selector */}
            <div className="mb-6">
              <label className="section-label block mb-2 px-0">Select Role</label>
              <div className="flex gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSelect(r)}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200"
                    style={{
                      background: role === r.id ? r.bg : '#F1F3FF',
                      color: role === r.id ? r.color : '#424752',
                    }}
                  >
                    <span className="mr-1">{r.icon}</span> {r.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {/* Email */}
              <div>
                <label className="section-label block mb-1.5 px-0">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="clinical-input pl-9"
                    placeholder="dr.sharma@hospital.org"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="section-label block mb-1.5 px-0">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="clinical-input pl-9"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-on-surface-variant cursor-pointer">
                  <input type="checkbox" defaultChecked style={{ accentColor: '#003D9B' }} />
                  Remember device
                </label>
                <button type="button" className="text-sm font-semibold text-primary hover:underline">
                  Forgot password?
                </button>
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="btn-primary w-full justify-center mt-2"
              >
                {loading ? (
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
                ) : (
                  <LogIn size={16} />
                )}
                {loading ? 'Authenticating...' : 'Sign In Securely'}
              </motion.button>
            </form>

            {/* Demo credentials */}
            <div className="mt-6 p-4 rounded-xl bg-surface-low secure-glow">
              <p className="text-xs font-semibold text-center text-on-surface-variant mb-2">
                Demo Credentials
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs text-center text-on-surface-variant">
                <div><div className="font-semibold text-on-surface">Doctor</div><div>dr.sharma</div></div>
                <div><div className="font-semibold text-on-surface">Patient</div><div>p.kumar</div></div>
                <div><div className="font-semibold text-on-surface">Admin</div><div>admin</div></div>
              </div>
              <div className="text-center mt-2 text-xs text-on-surface-variant/70">
                Password: <code className="font-mono text-primary">ClinicalMind2024</code>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-on-surface-variant/60">
              AES-256 encrypted · HIPAA compliant infrastructure<br />
              <span className="text-secondary font-semibold">● System Operational</span>
            </p>
          </div>
        </motion.div>
      </div>
    </>
  );
}
