import Head from 'next/head';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import Layout from '@/components/Layout';

const MOCK_USERS = [
  { id: 'usr_001', name: 'Dr. Priya Sharma', email: 'dr.sharma@aiims.edu', role: 'doctor', dept: 'Cardiology', status: 'active', analyses: 847 },
  { id: 'usr_002', name: 'Rohit Kumar', email: 'p.kumar@gmail.com', role: 'patient', dept: '—', status: 'active', analyses: 23 },
  { id: 'usr_003', name: 'Super Admin', email: 'admin@clinicalmind.io', role: 'admin', dept: 'IT/Security', status: 'active', analyses: 1204 },
  { id: 'usr_004', name: 'Dr. Arun Mehta', email: 'arun.mehta@hospital.in', role: 'doctor', dept: 'Neurology', status: 'active', analyses: 512 },
  { id: 'usr_005', name: 'Sita Devi', email: 's.devi@patient.in', role: 'patient', dept: '—', status: 'inactive', analyses: 5 },
];

const ROLE_COLORS: Record<string, string> = { doctor: 'tag-primary', patient: 'tag-success', admin: 'tag-purple' };

export default function AdminPage() {
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== 'admin') router.push('/dashboard');
  }, [user, router]);

  if (user?.role !== 'admin') return null;

  return (
    <>
      <Head><title>User Management — ClinicalMind</title></Head>
      <Layout title="User Management">
        <p className="text-on-surface-variant text-sm mb-6">
          Admin panel — manage users, roles, and access permissions.
        </p>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Total Users', value: '5', color: '#003D9B' },
            { label: 'Doctors', value: '2', color: '#006C47' },
            { label: 'Active Sessions', value: '3', color: '#774B81' },
          ].map(k => (
            <div key={k.label} className="card text-center">
              <p className="text-3xl font-black" style={{ color: k.color }}>{k.value}</p>
              <p className="text-xs text-on-surface-variant mt-1">{k.label}</p>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-headline font-bold">All Users</h3>
            <button className="btn-primary text-sm py-2">+ Add User</button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-outline-variant/20 text-left">
                  {['Name', 'Email', 'Role', 'Department', 'Analyses', 'Status', 'Actions'].map(h => (
                    <th key={h} className="py-3 pr-4 text-xs text-on-surface-variant font-semibold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MOCK_USERS.map((u, i) => (
                  <motion.tr key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                    className="border-b border-outline-variant/10 hover:bg-surface-low transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                          style={{ background: 'linear-gradient(135deg,#003D9B,#006C47)' }}>
                          {u.name.charAt(0)}
                        </div>
                        <span className="font-semibold">{u.name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-on-surface-variant text-xs">{u.email}</td>
                    <td className="py-3 pr-4"><span className={`tag ${ROLE_COLORS[u.role]}`}>{u.role}</span></td>
                    <td className="py-3 pr-4 text-on-surface-variant">{u.dept}</td>
                    <td className="py-3 pr-4 font-semibold text-primary">{u.analyses}</td>
                    <td className="py-3 pr-4">
                      <span className={`tag ${u.status === 'active' ? 'tag-success' : 'tag-warning'}`}>{u.status}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex gap-2">
                        <button className="text-xs text-primary font-semibold hover:underline">Edit</button>
                        <button className="text-xs text-error font-semibold hover:underline">Suspend</button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Layout>
    </>
  );
}
