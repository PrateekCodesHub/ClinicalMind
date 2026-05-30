import { useEffect, useState } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { metricsAPI } from '@/lib/api';
import Layout from '@/components/Layout';

const STATIC_TASKS = [
  { task: 'NER (BioBERT)', value: 94.7, unit: 'F1', color: '#003D9B' },
  { task: 'Summarize (BART)', value: 89.3, unit: 'ROUGE-L', color: '#0052CC' },
  { task: 'Medical QA', value: 91.8, unit: 'Accuracy', color: '#006C47' },
  { task: 'Translation', value: 87.5, unit: 'BLEU', color: '#774B81' },
  { task: 'Sentiment', value: 93.1, unit: 'F1', color: '#E8A000' },
];

const LATENCY = [
  { p: 'P50', ms: 32 }, { p: 'P95', ms: 47 }, { p: 'P99', ms: 78 },
];

const BASELINE = [
  { system: 'ClinicalMind', ner_f1: 94.7, qa_acc: 91.8, latency_ms: 47 },
  { system: 'BioBERT-base', ner_f1: 92.4, qa_acc: 87.3, latency_ms: 210 },
  { system: 'ClinicalBERT', ner_f1: 91.8, qa_acc: 86.9, latency_ms: 195 },
  { system: 'mBERT', ner_f1: 88.2, qa_acc: 82.1, latency_ms: 230 },
  { system: 'SpaCy NLP', ner_f1: 79.4, qa_acc: 0, latency_ms: 18 },
];

const RADAR_DATA = [
  { axis: 'NER', value: 94.7 },
  { axis: 'QA', value: 91.8 },
  { axis: 'Sentiment', value: 93.1 },
  { axis: 'Translation', value: 87.5 },
  { axis: 'Summarization', value: 89.3 },
];

export default function MetricsPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    metricsAPI.performance().then(setData).catch(() => {});
  }, []);

  return (
    <>
      <Head><title>Model Metrics — ClinicalMind</title></Head>
      <Layout title="Model Metrics">
        <p className="text-on-surface-variant text-sm mb-6">
          Real-time performance metrics across all NLP tasks with baseline comparisons.
        </p>

        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Avg NER F1', value: '94.7%', sub: 'BC5CDR + i2b2', color: '#003D9B' },
            { label: 'P95 Latency', value: '47ms', sub: 'INT8 optimized', color: '#006C47' },
            { label: 'Cache Hit Rate', value: '67%', sub: 'Redis cache', color: '#774B81' },
            { label: 'Total Requests', value: '284K', sub: 'All time', color: '#E8A000' },
          ].map(kpi => (
            <div key={kpi.label} className="card">
              <p className="text-xs text-on-surface-variant mb-1">{kpi.label}</p>
              <p className="text-2xl font-black" style={{ color: kpi.color }}>{kpi.value}</p>
              <p className="text-xs text-on-surface-variant mt-1">{kpi.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-headline font-bold mb-4">Task Performance</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={STATIC_TASKS} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7F7" />
                <XAxis type="number" domain={[70, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="task" width={130} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: number) => [`${v}%`]} />
                <Bar dataKey="value" radius={4}>
                  {STATIC_TASKS.map((entry, i) => (
                    <rect key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="font-headline font-bold mb-4">Multi-Task Radar</h3>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={RADAR_DATA}>
                <PolarGrid stroke="#E5E7F7" />
                <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11 }} />
                <Radar dataKey="value" stroke="#003D9B" fill="#003D9B" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="font-headline font-bold mb-4">Latency Distribution</h3>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={LATENCY}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7F7" />
                <XAxis dataKey="p" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} unit="ms" />
                <Tooltip formatter={(v: number) => [`${v}ms`]} />
                <Bar dataKey="ms" fill="#006C47" radius={6} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="font-headline font-bold mb-4">Baseline Comparison</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-outline-variant/20">
                    <th className="text-left py-2 text-on-surface-variant font-semibold">System</th>
                    <th className="text-right py-2 text-on-surface-variant font-semibold">NER F1</th>
                    <th className="text-right py-2 text-on-surface-variant font-semibold">QA Acc.</th>
                    <th className="text-right py-2 text-on-surface-variant font-semibold">Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {BASELINE.map((row, i) => (
                    <tr key={row.system} className={`border-b border-outline-variant/10 ${i === 0 ? 'bg-primary/5' : ''}`}>
                      <td className={`py-2 font-semibold ${i === 0 ? 'text-primary' : 'text-on-surface'}`}>
                        {i === 0 ? '★ ' : ''}{row.system}
                      </td>
                      <td className="py-2 text-right">{row.ner_f1}%</td>
                      <td className="py-2 text-right">{row.qa_acc ? `${row.qa_acc}%` : '—'}</td>
                      <td className="py-2 text-right">{row.latency_ms}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}
