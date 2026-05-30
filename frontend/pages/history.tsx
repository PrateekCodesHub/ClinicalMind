import { useEffect, useState } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { metricsAPI } from '@/lib/api';
import { useNLPStore } from '@/lib/store';
import Layout from '@/components/Layout';

const TASK_COLORS: Record<string, string> = {
  NER: '#003D9B', Summarize: '#006C47', QA: '#774B81', Translate: '#E8A000', Sentiment: '#BA1A1A',
};

const STATIC_HISTORY = [
  { doc: 'Discharge Summary — Cardiac Ward', task: 'NER', conf: 94.7, lang: 'EN', time: '2 min ago' },
  { doc: 'Patient Feedback Form (Hindi)', task: 'Sentiment', conf: 89.3, lang: 'HI', time: '8 min ago' },
  { doc: 'Radiology Report PDF', task: 'Summarize', conf: 91.8, lang: 'EN', time: '15 min ago' },
  { doc: 'ICU Clinical Notes', task: 'QA', conf: 96.1, lang: 'EN', time: '1 hr ago' },
  { doc: 'Prescription — Tamil', task: 'Translate', conf: 87.5, lang: 'TA', time: '2 hr ago' },
  { doc: 'Lab Report — Blood Panel', task: 'NER', conf: 93.2, lang: 'EN', time: '3 hr ago' },
  { doc: 'Patient Feedback (Telugu)', task: 'Sentiment', conf: 88.1, lang: 'TE', time: '4 hr ago' },
  { doc: 'Discharge Summary — Neuro', task: 'Summarize', conf: 90.4, lang: 'EN', time: '5 hr ago' },
];

export default function HistoryPage() {
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const { results: localResults } = useNLPStore();
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    metricsAPI.history().then(setStats).catch(() => {});
  }, []);

  const tasks = ['All', 'NER', 'Summarize', 'QA', 'Translate', 'Sentiment'];
  const filtered = STATIC_HISTORY.filter(h => filter === 'All' || h.task === filter);

  return (
    <>
      <Head><title>Analysis History — ClinicalMind</title></Head>
      <Layout title="Analysis History">
        <p className="text-on-surface-variant text-sm mb-6">
          All clinical text analyses with confidence scores, task types, and timestamps.
        </p>

        {stats && (
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Analyses', value: String((stats as { total_analyses: number }).total_analyses || 0) },
              { label: 'Today', value: String((stats as { analyses_today: number }).analyses_today || 0) },
              { label: 'Avg Confidence', value: `${(((stats as { avg_confidence: number }).avg_confidence || 0) * 100).toFixed(1)}%` },
              { label: 'Languages', value: Object.keys((stats as { by_language: object }).by_language || {}).length.toString() },
            ].map(k => (
              <div key={k.label} className="card text-center">
                <p className="text-2xl font-black text-primary">{k.value}</p>
                <p className="text-xs text-on-surface-variant mt-1">{k.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-headline font-bold">Recent Analyses</h3>
            <div className="flex gap-1">
              {tasks.map(t => (
                <button key={t} onClick={() => setFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filter === t ? 'bg-primary text-white' : 'bg-surface-low text-on-surface-variant hover:bg-surface-mid'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {filtered.map((h, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center gap-4 p-3 rounded-xl bg-surface-low hover:bg-surface-mid transition-colors">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: TASK_COLORS[h.task] || '#003D9B' }}>
                  {h.task[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">{h.doc}</p>
                  <p className="text-xs text-on-surface-variant">{h.time}</p>
                </div>
                <span className="tag tag-primary">{h.task}</span>
                <span className="tag tag-success">{h.lang}</span>
                <span className="text-xs font-bold text-primary w-12 text-right">{h.conf}%</span>
              </motion.div>
            ))}
          </div>

          {localResults.length > 0 && (
            <>
              <div className="section-label px-0 mt-6 mb-3">This Session</div>
              {localResults.slice(0, 5).map((r, i) => (
                <div key={r.id} className="flex items-center gap-4 p-3 rounded-xl bg-primary/5 mb-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                    style={{ background: TASK_COLORS[r.task.toUpperCase()] || '#003D9B' }}>
                    {r.task[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{r.input.slice(0, 60)}...</p>
                    <p className="text-xs text-on-surface-variant">{new Date(r.timestamp).toLocaleTimeString()}</p>
                  </div>
                  <span className="tag tag-primary">{r.task.toUpperCase()}</span>
                  <span className="text-xs text-on-surface-variant">{r.processingTime}ms</span>
                </div>
              ))}
            </>
          )}
        </div>
      </Layout>
    </>
  );
}
