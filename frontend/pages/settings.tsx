import { useState } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import Layout from '@/components/Layout';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    anonymize: true, explanations: true, caching: true, notifications: true,
    defaultLang: 'en', confidenceThreshold: 75, maxTokens: 512, model: 'biobert',
  });

  const save = () => toast.success('Settings saved successfully');

  return (
    <>
      <Head><title>Settings — ClinicalMind</title></Head>
      <Layout title="Settings">
        <p className="text-on-surface-variant text-sm mb-6">
          Configure NLP pipeline behaviour, privacy controls, and display preferences.
        </p>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="card">
              <h3 className="font-headline font-bold mb-4">Privacy & Security</h3>
              {[
                { key: 'anonymize', label: 'Auto-anonymize PII (HIPAA)', desc: 'Automatically redact PHI before processing' },
                { key: 'caching', label: 'Enable Response Caching', desc: 'Cache results in Redis for faster responses' },
                { key: 'notifications', label: 'Security Notifications', desc: 'Alert on unusual access patterns' },
              ].map(item => (
                <div key={item.key} className="flex justify-between items-start mb-4 last:mb-0">
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{item.label}</p>
                    <p className="text-xs text-on-surface-variant">{item.desc}</p>
                  </div>
                  <button
                    onClick={() => setSettings(s => ({ ...s, [item.key]: !s[item.key as keyof typeof s] }))}
                    className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ml-4 ${settings[item.key as keyof typeof settings] ? 'bg-primary' : 'bg-outline-variant'}`}>
                    <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings[item.key as keyof typeof settings] ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>

            <div className="card">
              <h3 className="font-headline font-bold mb-4">Model Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="section-label block px-0 mb-1">Default NLP Model</label>
                  <select value={settings.model} onChange={e => setSettings(s => ({ ...s, model: e.target.value }))}
                    className="clinical-input">
                    <option value="biobert">BioBERT (d4data/biomedical-ner-all)</option>
                    <option value="clinicalbert">ClinicalBERT</option>
                    <option value="mbert">mBERT (Multilingual)</option>
                  </select>
                </div>
                <div>
                  <label className="section-label block px-0 mb-1">Default Language</label>
                  <select value={settings.defaultLang} onChange={e => setSettings(s => ({ ...s, defaultLang: e.target.value }))}
                    className="clinical-input">
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="ta">Tamil</option>
                    <option value="te">Telugu</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card">
              <h3 className="font-headline font-bold mb-4">Analysis Options</h3>
              <div className="space-y-4">
                <div>
                  <label className="section-label block px-0 mb-2">
                    Confidence Threshold: {settings.confidenceThreshold}%
                  </label>
                  <input type="range" min={50} max={99} value={settings.confidenceThreshold}
                    onChange={e => setSettings(s => ({ ...s, confidenceThreshold: Number(e.target.value) }))}
                    className="w-full accent-primary" />
                  <div className="flex justify-between text-xs text-on-surface-variant mt-1">
                    <span>50% (Permissive)</span><span>99% (Strict)</span>
                  </div>
                </div>

                <div>
                  <label className="section-label block px-0 mb-2">
                    Max Sequence Length: {settings.maxTokens} tokens
                  </label>
                  <input type="range" min={128} max={512} step={64} value={settings.maxTokens}
                    onChange={e => setSettings(s => ({ ...s, maxTokens: Number(e.target.value) }))}
                    className="w-full accent-primary" />
                </div>

                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-semibold text-on-surface">Include SHAP Explanations</p>
                    <p className="text-xs text-on-surface-variant">Slower but interpretable</p>
                  </div>
                  <button
                    onClick={() => setSettings(s => ({ ...s, explanations: !s.explanations }))}
                    className={`relative w-11 h-6 rounded-full transition-colors ${settings.explanations ? 'bg-primary' : 'bg-outline-variant'}`}>
                    <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings.explanations ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="font-headline font-bold mb-4">System Info</h3>
              <div className="space-y-2 text-sm">
                {[
                  ['Backend', 'FastAPI 0.111 + Python 3.10'],
                  ['Frontend', 'Next.js 14 + TypeScript'],
                  ['NLP Engine', 'HuggingFace Transformers'],
                  ['Vector DB', 'FAISS (CPU)'],
                  ['Auth', 'JWT (HS256, 8h expiry)'],
                  ['Version', 'ClinicalMind v1.0.0'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-on-surface-variant">{k}</span>
                    <span className="font-semibold text-on-surface text-xs">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
              onClick={save} className="btn-primary w-full justify-center">
              💾 Save Settings
            </motion.button>
          </div>
        </div>
      </Layout>
    </>
  );
}
