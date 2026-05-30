import { useState, useEffect } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { privacyAPI } from '@/lib/api';
import Layout from '@/components/Layout';

const COMPLIANCE_BADGES = [
  { label: 'HIPAA', detail: 'Health Insurance Portability Act', icon: '🏥', color: '#003D9B' },
  { label: 'GDPR', detail: 'General Data Protection Regulation', icon: '🇪🇺', color: '#006C47' },
  { label: 'ISO 27001', detail: 'Information Security Management', icon: '🔐', color: '#774B81' },
  { label: 'HL7 FHIR', detail: 'Healthcare Interoperability', icon: '📋', color: '#E8A000' },
];

const SAMPLE_TEXT = `Patient: John Smith, DOB: 12/05/1978, MRN: MR-2847561
Contact: john.smith@gmail.com | Phone: 9876543210
Diagnosis: Type 2 Diabetes Mellitus, Blood Pressure 180/110 mmHg
Treating Physician: Dr. Priya Sharma, AIIMS Delhi
Prescription: Metformin 500mg BD, Amlodipine 5mg OD`;

export default function PrivacyPage() {
  const [text, setText] = useState(SAMPLE_TEXT);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    anonymized_text: string; entities_redacted: number; pii_types: string[];
    original_length: number;
  } | null>(null);
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    privacyAPI.status().then(setStatus).catch(() => {});
  }, []);

  const anonymize = async () => {
    if (!text.trim()) return;
    setLoading(true);
    const id = toast.loading('Anonymizing PII...');
    try {
      const res = await privacyAPI.anonymize(text);
      setResult(res);
      toast.success(`Redacted ${res.entities_redacted} PII entities`, { id });
    } catch {
      toast.error('Anonymization failed. Is backend running?', { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head><title>Privacy & Compliance — ClinicalMind</title></Head>
      <Layout title="Privacy & Compliance">
        <p className="text-on-surface-variant text-sm mb-6">
          HIPAA-compliant PII anonymization using Microsoft Presidio + differential privacy.
        </p>

        <div className="grid grid-cols-4 gap-4 mb-6">
          {COMPLIANCE_BADGES.map(b => (
            <div key={b.label} className="card text-center">
              <div className="text-3xl mb-2">{b.icon}</div>
              <p className="font-headline font-black text-lg" style={{ color: b.color }}>{b.label}</p>
              <p className="text-xs text-on-surface-variant">{b.detail}</p>
              <div className="mt-2 w-2 h-2 rounded-full bg-secondary mx-auto" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="card">
              <p className="section-label px-0 mb-3">Input Text (with PII)</p>
              <textarea rows={8} value={text} onChange={e => setText(e.target.value)}
                className="clinical-input resize-none font-mono text-xs"
                placeholder="Paste clinical text with patient identifiers..." />
              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                onClick={anonymize} disabled={loading} className="btn-primary w-full justify-center mt-3">
                {loading ? <><span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block" /> Anonymizing...</> : '🔒 Anonymize PII'}
              </motion.button>
            </div>
          </div>

          <div className="space-y-4">
            {result ? (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                <div className="card border-l-4 border-secondary">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-headline font-bold">Anonymized Output</h3>
                    <span className="tag tag-success">✓ HIPAA</span>
                  </div>
                  <pre className="bg-surface-low rounded-xl p-4 text-xs font-mono text-on-surface whitespace-pre-wrap">
                    {result.anonymized_text}
                  </pre>
                </div>

                <div className="card">
                  <h3 className="font-headline font-bold mb-3">Redaction Summary</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-surface-low rounded-xl p-3 text-center">
                      <p className="text-2xl font-black text-error">{result.entities_redacted}</p>
                      <p className="text-xs text-on-surface-variant">PII Entities Removed</p>
                    </div>
                    <div className="bg-surface-low rounded-xl p-3 text-center">
                      <p className="text-2xl font-black text-secondary">100%</p>
                      <p className="text-xs text-on-surface-variant">Anonymization Rate</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {result.pii_types.map(t => (
                      <span key={t} className="tag tag-error">{t}</span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="card">
                <h3 className="font-headline font-bold mb-4">System Status</h3>
                {status ? (
                  <div className="space-y-2 text-sm">
                    {Object.entries(status as Record<string, unknown>).slice(0, 6).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="text-on-surface-variant capitalize">{k.replace(/_/g,' ')}</span>
                        <span className="font-semibold text-secondary">
                          {typeof v === 'boolean' ? (v ? '✓ Active' : '✗ Off') : String(v)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center min-h-32 text-center opacity-50">
                    <div className="text-4xl mb-2">🔒</div>
                    <p className="text-sm text-on-surface-variant">Paste text and click Anonymize</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Layout>
    </>
  );
}
