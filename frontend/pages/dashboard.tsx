import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { metricsAPI, ragAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Layout from '@/components/Layout';

interface KPI { label: string; value: string; unit?: string; change: string; positive: boolean; color: string; bg: string; icon: string; }
interface TaskMetric { task: string; value: number; unit: string; color: string; }
interface PipelineItem { name: string; model: string; status: 'running' | 'queued' | 'complete'; load: string; }

const KPIS: KPI[] = [
  { label: 'Total Analyses', value: '2,847', change: '↑ 12.4%', positive: true, color: '#003D9B', bg: '#DAE2FF', icon: '🔬' },
  { label: 'Avg Latency P95', value: '47', unit: 'ms', change: 'INT8 optimized', positive: true, color: '#006C47', bg: '#CCFADF', icon: '⚡' },
  { label: 'mBERT BLEU Score', value: '96.2', unit: '%', change: '12 languages', positive: true, color: '#774B81', bg: '#F5BFFE', icon: '🌐' },
  { label: 'PII Anonymization', value: '100', unit: '%', change: 'HIPAA ✓', positive: true, color: '#006C47', bg: '#CCFADF', icon: '🛡️' },
];

const TASKS: TaskMetric[] = [
  { task: 'NER (BioBERT)', value: 94.7, unit: '% F1', color: '#003D9B' },
  { task: 'Summarization (BART)', value: 89.3, unit: '% ROUGE-L', color: '#0052CC' },
  { task: 'Medical QA', value: 91.8, unit: '% Acc.', color: '#006C47' },
  { task: 'Translation (mBERT)', value: 87.5, unit: '% BLEU', color: '#774B81' },
  { task: 'Sentiment Detection', value: 93.1, unit: '% F1', color: '#E8A000' },
];

const PIPELINES: PipelineItem[] = [
  { name: 'NER Extraction', model: 'BioBERT-v2', status: 'running', load: '78%' },
  { name: 'RAG Query Engine', model: 'FAISS+GPT-4', status: 'running', load: '45%' },
  { name: 'OCR Processing', model: 'Tesseract 5.0', status: 'queued', load: '—' },
  { name: 'Anonymization', model: 'Presidio NER', status: 'complete', load: '100%' },
  { name: 'Translation', model: 'IndicTrans2', status: 'complete', load: '100%' },
];

const HISTORY = [
  { doc: 'Discharge Summary — Cardiac Ward', task: 'NER', conf: 94.7, lang: 'EN' },
  { doc: 'Patient Feedback Form (Hindi)', task: 'Sentiment', conf: 89.3, lang: 'HI' },
  { doc: 'Radiology Report PDF', task: 'Summarize', conf: 91.8, lang: 'EN' },
  { doc: 'ICU Clinical Notes', task: 'QA', conf: 96.1, lang: 'EN' },
  { doc: 'Prescription — Tamil', task: 'Translate', conf: 87.5, lang: 'TA' },
];

const LANG_DIST = [
  { lang: 'English', pct: 58, color: '#003D9B' },
  { lang: 'Hindi', pct: 22, color: '#006C47' },
  { lang: 'Tamil', pct: 11, color: '#774B81' },
  { lang: 'Telugu', pct: 5, color: '#E8A000' },
  { lang: 'Bengali', pct: 4, color: '#BA1A1A' },
];

const STATUS_STYLES = {
  running: { bg: '#CCFADF', text: '#006C47', dot: '#006C47', pulse: true },
  queued:  { bg: '#FFF3CD', text: '#7A5800', dot: '#E8A000', pulse: false },
  complete:{ bg: '#DAE2FF', text: '#003D9B', dot: '#003D9B', pulse: false },
};

export default function Dashboard() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [metrics, setMetrics] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    metricsAPI.performance().then(setMetrics).catch(console.error).finally(() => setLoading(false));
  }, [isAuthenticated, router]);

  return (
    <>
      <Head><title>Dashboard — ClinicalMind</title></Head>
      <Layout title="Dashboard">
        {/* Page header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="section-label px-0 mb-1">
              {new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
            </p>
            <h2 className="font-headline font-extrabold text-on-surface text-3xl">System Overview</h2>
            <p className="text-on-surface-variant text-sm mt-1">
              Monitoring clinical NLP pipelines, model performance, and active analyses.
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost flex items-center gap-2">📥 Export</button>
            <Link href="/analyze">
              <button className="btn-primary">▶ Run Analysis</button>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {KPIS.map((kpi, i) => (
            <motion.div key={kpi.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card cursor-pointer hover:shadow-float transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                  style={{ background: kpi.bg }}>
                  {kpi.icon}
                </div>
                <span className={`tag ${kpi.positive ? 'tag-success' : 'tag-warning'} text-[10px]`}>
                  {kpi.change}
                </span>
              </div>
              <div className="font-headline font-extrabold text-on-surface" style={{ fontSize: '2rem', lineHeight: 1 }}>
                {kpi.value}
                {kpi.unit && <span className="text-base opacity-60 ml-0.5">{kpi.unit}</span>}
              </div>
              <div className="text-on-surface-variant text-sm mt-1">{kpi.label}</div>
              <div className="conf-track mt-3">
                <motion.div className="conf-bar"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(parseFloat(kpi.value), 100)}%` }}
                  transition={{ duration: 1, delay: 0.3 + i * 0.05 }}
                  style={{ background: `linear-gradient(90deg, ${kpi.color}, ${kpi.color}99)` }}
                />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-3 gap-6 mb-6">
          {/* Task Performance */}
          <div className="card col-span-2">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h3 className="font-headline font-bold text-on-surface">NLP Task Performance</h3>
                <p className="text-on-surface-variant text-xs mt-0.5">Multi-task model evaluation metrics</p>
              </div>
              <select className="text-xs border-none bg-surface-low px-3 py-1.5 rounded-lg text-on-surface-variant font-medium">
                <option>Last 30 days</option><option>Last 7 days</option><option>All time</option>
              </select>
            </div>
            <div className="space-y-4">
              {TASKS.map((t, i) => (
                <div key={t.task}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-semibold text-on-surface">{t.task}</span>
                    <span className="font-headline font-extrabold text-sm" style={{ color: t.color }}>
                      {t.value}{t.unit}
                    </span>
                  </div>
                  <div className="conf-track">
                    <motion.div className="conf-bar"
                      initial={{ width: 0 }}
                      animate={{ width: `${t.value}%` }}
                      transition={{ duration: 1, delay: 0.2 + i * 0.1 }}
                      style={{ background: `linear-gradient(90deg, ${t.color}, ${t.color}99)` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Pipelines */}
          <div className="card">
            <h3 className="font-headline font-bold text-on-surface mb-1">Active Pipelines</h3>
            <p className="text-on-surface-variant text-xs mb-4">Real-time inference status</p>
            <div className="space-y-3">
              {PIPELINES.map((p) => {
                const s = STATUS_STYLES[p.status];
                return (
                  <div key={p.name} className="flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: s.dot, animation: s.pulse ? 'pulseDot 2s ease-in-out infinite' : 'none' }} />
                      <div>
                        <div className="text-sm font-semibold text-on-surface leading-tight">{p.name}</div>
                        <div className="text-[11px] text-on-surface-variant">{p.model}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="tag text-[10px]" style={{ background: s.bg, color: s.text }}>
                        {p.status.toUpperCase()}
                      </span>
                      <div className="text-[10px] text-on-surface-variant mt-0.5">{p.load}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom grid */}
        <div className="grid grid-cols-3 gap-6">
          {/* Recent Analyses */}
          <div className="card col-span-2">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-headline font-bold text-on-surface">Recent Analyses</h3>
              <Link href="/history" className="text-primary text-xs font-bold hover:underline">View all →</Link>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr>
                  {['Document','Task','Confidence','Status'].map(h => (
                    <th key={h} className="text-left pb-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/60">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HISTORY.map((h, i) => (
                  <tr key={i} className="hover:bg-surface-low/50 transition-colors">
                    <td className="py-2.5 font-semibold text-on-surface truncate max-w-[180px]">{h.doc}</td>
                    <td className="py-2.5 px-3"><span className="tag tag-primary">{h.task}</span></td>
                    <td className="py-2.5 px-3 font-bold text-primary">{h.conf}%</td>
                    <td className="py-2.5"><span className="tag tag-success">✓ Done</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Language Distribution */}
          <div className="card">
            <h3 className="font-headline font-bold text-on-surface mb-1">Language Distribution</h3>
            <p className="text-on-surface-variant text-xs mb-4">Input corpus analysis</p>
            <div className="space-y-3">
              {LANG_DIST.map((l) => (
                <div key={l.lang}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-semibold text-on-surface">{l.lang}</span>
                    <span className="font-bold" style={{ color: l.color }}>{l.pct}%</span>
                  </div>
                  <div className="conf-track">
                    <motion.div className="conf-bar"
                      initial={{ width: 0 }}
                      animate={{ width: `${l.pct}%` }}
                      transition={{ duration: 0.8, delay: 0.4 }}
                      style={{ background: `linear-gradient(90deg, ${l.color}, ${l.color}99)` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}
