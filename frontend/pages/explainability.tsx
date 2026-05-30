import { useState } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { nlpAPI } from '@/lib/api';
import Layout from '@/components/Layout';

const SAMPLE = `Patient presents with a 3-day history of severe headache, nausea, and photophobia. Blood pressure: 180/110 mmHg. History of Type 2 Diabetes Mellitus (HbA1c: 9.2%). Currently on Metformin 500mg BD, Amlodipine 5mg OD.`;

export default function ExplainabilityPage() {
  const [text, setText] = useState(SAMPLE);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    entities: { text: string; label: string; confidence: number }[];
    explanation?: {
      shap_values: { token: string; shap_value: number; positive: boolean }[];
      attention_weights: { token: string; weight: number }[];
      rationale: string;
    };
    processing_time_ms: number;
  } | null>(null);

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true);
    const id = toast.loading('Computing SHAP explanations...');
    try {
      const res = await nlpAPI.ner({ text, include_explanation: true, anonymize_pii: false });
      setResult(res as typeof result);
      toast.success('SHAP analysis complete', { id });
    } catch {
      toast.error('Analysis failed. Is backend running?', { id });
    } finally {
      setLoading(false);
    }
  };

  const shap = result?.explanation?.shap_values || [];
  const attn = result?.explanation?.attention_weights || [];

  return (
    <>
      <Head><title>Explainability — ClinicalMind</title></Head>
      <Layout title="Explainability (SHAP + Attention)">
        <p className="text-on-surface-variant text-sm mb-6">
          Interpret model decisions using SHAP values and attention weights for clinical transparency.
        </p>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="card">
              <p className="section-label px-0 mb-3">Clinical Text</p>
              <textarea rows={6} value={text} onChange={e => setText(e.target.value)}
                className="clinical-input resize-none" placeholder="Enter clinical text..." />
              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                onClick={run} disabled={loading} className="btn-primary w-full justify-center mt-3">
                {loading ? <><span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block" /> Computing...</> : '💡 Run SHAP Analysis'}
              </motion.button>
            </div>

            {result && (
              <div className="card">
                <h3 className="font-headline font-bold mb-3">Entities Detected</h3>
                <div className="space-y-2">
                  {result.entities.slice(0, 8).map((e, i) => (
                    <div key={i} className="flex justify-between items-center text-sm">
                      <span className="font-semibold">{e.text}</span>
                      <div className="flex gap-2 items-center">
                        <span className="tag tag-primary">{e.label}</span>
                        <span className="text-xs text-on-surface-variant">{(e.confidence * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {result?.explanation ? (
              <>
                <div className="card">
                  <h3 className="font-headline font-bold mb-1">Model Rationale</h3>
                  <p className="text-sm text-on-surface leading-relaxed bg-surface-low rounded-xl p-3">
                    {result.explanation.rationale}
                  </p>
                </div>

                <div className="card">
                  <h3 className="font-headline font-bold mb-4">SHAP Token Contributions</h3>
                  <div className="space-y-2">
                    {shap.slice(0, 10).map((s, i) => (
                      <div key={i} className="flex items-center gap-3 text-xs">
                        <span className="w-24 text-right font-semibold truncate text-on-surface">{s.token}</span>
                        <div className="flex-1 h-5 bg-surface-low rounded-full overflow-hidden relative">
                          <div className={`absolute top-0 h-full rounded-full ${s.positive ? 'left-1/2' : 'right-1/2'}`}
                            style={{
                              width: `${Math.min(Math.abs(s.shap_value) * 100, 50)}%`,
                              background: s.positive ? 'linear-gradient(90deg,#003D9B,#0052CC)' : 'linear-gradient(90deg,#BA1A1A,#E53935)',
                            }} />
                        </div>
                        <span className={`w-14 font-bold text-right ${s.positive ? 'text-primary' : 'text-error'}`}>
                          {s.positive ? '+' : ''}{s.shap_value.toFixed(3)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <h3 className="font-headline font-bold mb-4">Attention Weights</h3>
                  <div className="space-y-2">
                    {attn.slice(0, 8).map((a, i) => (
                      <div key={i} className="flex items-center gap-3 text-xs">
                        <span className="w-24 text-right font-semibold truncate text-on-surface">{a.token}</span>
                        <div className="flex-1 h-3 bg-surface-low rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-tertiary to-primary"
                            style={{ width: `${a.weight * 100}%` }} />
                        </div>
                        <span className="w-10 text-right text-on-surface-variant">{(a.weight * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="card flex flex-col items-center justify-center min-h-64 text-center opacity-50">
                <div className="text-4xl mb-3">💡</div>
                <p className="font-semibold text-on-surface-variant">Run analysis to see explanations</p>
                <p className="text-xs text-on-surface-variant/70 mt-1">SHAP values and attention weights appear here</p>
              </div>
            )}
          </div>
        </div>
      </Layout>
    </>
  );
}
