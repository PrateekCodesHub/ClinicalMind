import Head from 'next/head';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import Layout from '@/components/Layout';

export default function ProfilePage() {
  const { user } = useAuthStore();
  if (!user) return null;

  const ROLE_COLOR: Record<string, string> = { doctor: 'tag-primary', patient: 'tag-success', admin: 'tag-purple' };

  return (
    <>
      <Head><title>Profile — ClinicalMind</title></Head>
      <Layout title="My Profile">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="card text-center">
            <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-black mx-auto mb-4"
              style={{ background: 'linear-gradient(135deg, #003D9B, #006C47)' }}>
              {user.name.charAt(0)}
            </div>
            <h2 className="font-headline font-black text-2xl text-on-surface">{user.name}</h2>
            <p className="text-on-surface-variant text-sm mt-1">{user.email}</p>
            <div className="flex gap-2 justify-center mt-3">
              <span className={`tag ${ROLE_COLOR[user.role]}`}>{user.role}</span>
              {user.department && <span className="tag tag-primary">{user.department}</span>}
              {user.institution && <span className="tag tag-success">{user.institution}</span>}
            </div>
          </div>

          <div className="card">
            <h3 className="font-headline font-bold mb-4">Account Details</h3>
            <div className="space-y-3 text-sm">
              {[
                ['Full Name', user.name],
                ['Email', user.email],
                ['Role', user.role],
                ['Department', user.department || '—'],
                ['Institution', user.institution || '—'],
                ['User ID', user.id],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-2 border-b border-outline-variant/10">
                  <span className="text-on-surface-variant font-medium">{k}</span>
                  <span className="font-semibold text-on-surface">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="font-headline font-bold mb-4">Security</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold">Password</p>
                  <p className="text-xs text-on-surface-variant">Last changed: Never</p>
                </div>
                <button onClick={() => toast.success('Password reset email sent')}
                  className="btn-secondary text-xs py-2">Change Password</button>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold">Two-Factor Authentication</p>
                  <p className="text-xs text-on-surface-variant">Add an extra layer of security</p>
                </div>
                <button onClick={() => toast.success('2FA setup coming soon')}
                  className="btn-secondary text-xs py-2">Enable 2FA</button>
              </div>
            </div>
          </div>

          <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
            onClick={() => toast.success('Profile updated')}
            className="btn-primary w-full justify-center">
            💾 Save Profile
          </motion.button>
        </div>
      </Layout>
    </>
  );
}
