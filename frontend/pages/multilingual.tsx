import { useState } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { nlpAPI } from '@/lib/api';
import Layout from '@/components/Layout';

const LANG_PAIRS = [
  { src: 'en', tgt: 'hi', srcLabel: 'English', tgtLabel: 'Hindi', flag: '🇮🇳', bleu: 38.4 },
  { src: 'en', tgt: 'ta', srcLabel: 'English', tgtLabel: 'Tamil', flag: '🇮🇳', bleu: 35.1 },
  { src: 'en', tgt: 'te', srcLabel: 'English', tgtLabel: 'Telugu', flag: '🇮🇳', bleu: 33.8 },
  { src: 'en', tgt: 'bn', srcLabel: 'English', tgtLabel: 'Bengali', flag: '🇧🇩', bleu: 34.6 },
  { src: 'en', tgt: 'mr', srcLabel: 'English', tgtLabel: 'Marathi', flag: '🇮🇳', bleu: 31.2 },
];

const SAMPLES = {
  en: 'Patient presents with severe headache, nausea, and elevated blood pressure of 180/110 mmHg. Currently on Metformin 500mg for Type 2 Diabetes.',
  hi: 'मरीज़ को तेज सिरदर्द, मतली और 180/110 mmHg का उच्च रक्तचाप है। वर्तमान में टाइप 2 मधुमेह के लिए मेटफॉर्मिन 500mg पर हैं।',
  ta: 'நோயாளிக்கு கடுமையான தலைவலி, குமட்டல் மற்றும் 180/110 mmHg உயர் இரத்த அழுத்தம் உள்ளது.',
};

export default function MultilingualPage() {
  const [text, setText] = useState(SAMPLES.en);
  const [srcLang, setSrcLang] = useState('en');
  const [tgtLang, setTgtLang] = useState('hi');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    translated_text: string; bleu_estimate: number; model: string; processing_time_ms: number;
  } | null>(null);

  const translate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    const id = toast.loading('Translating...');
    try {
      const res = await nlpAPI.translate(text, srcLang, tgtLang);
      setResult(res);
      toast.success(`Translated in ${res.processing_time_ms.toFixed(0)}ms`, { id });
    } catch {
      toast.error('Translation failed. Is backend running?', { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head><title>Multilingual — ClinicalMind</title></Head>
      <Layout title="Multilingual NLP">
        <p className="text-on-surface-variant text-sm mb-6">
          Neural machine translation across 12 Indian and global languages using IndicTrans2 and Helsinki-NLP models.
        </p>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-4">
            <div className="card">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="section-label block px-0 mb-1">Source Language</label>
                  <select value={srcLang} onChange={e => setSrcLang(e.target.value)}
                    className="clinical-input">
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="ta">Tamil</option>
                  </select>
                </div>
                <div>
                  <label className="section-label block px-0 mb-1">Target Language</label>
                  <select value={tgtLang} onChange={e => setTgtLang(e.target.value)}
                    className="clinical-input">
                    <option value="hi">Hindi</option>
                    <option value="ta">Tamil</option>
                    <option value="te">Telugu</option>
                    <option value="bn">Bengali</option>
                    <option value="mr">Marathi</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 mb-2">
                {(['en','hi','ta'] as const).map(l => (
                  <button key={l} onClick={() => setText(SAMPLES[l])}
                    className="text-xs px-2 py-1 bg-primary/10 text-primary font-bold rounded uppercase">
                    Load {l.toUpperCase()}
                  </button>
                ))}
              </div>

              <textarea rows={5} value={text} onChange={e => setText(e.target.value)}
                className="clinical-input resize-none"
                placeholder="Enter clinical text to translate..." />

              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                onClick={translate} disabled={loading} className="btn-primary w-full justify-center mt-3">
                {loading ? <><span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block" /> Translating...</> : '🌐 Translate'}
              </motion.button>
            </div>

            {result && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-headline font-bold">Translation Result</h3>
                  <div className="flex gap-2">
                    <span className="tag tag-primary">BLEU: {(result.bleu_estimate * 100).toFixed(1)}</span>
                    <span className="tag tag-success">⏱ {result.processing_time_ms.toFixed(0)}ms</span>
                  </div>
                </div>
                <div className="bg-surface-low rounded-xl p-4 text-sm leading-relaxed text-on-surface">
                  {result.translated_text}
                </div>
                <p className="text-xs text-on-surface-variant mt-2">Model: {result.model}</p>
              </motion.div>
            )}
          </div>

          <div className="space-y-4">
            <div className="card">
              <h3 className="font-headline font-bold mb-4">Supported Language Pairs</h3>
              <div className="space-y-3">
                {LANG_PAIRS.map((lp) => (
                  <div key={lp.tgt} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span>{lp.flag}</span>
                      <div>
                        <p className="text-xs font-semibold text-on-surface">{lp.srcLabel} → {lp.tgtLabel}</p>
                      </div>
                    </div>
                    <span className="tag tag-primary">BLEU {lp.bleu}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="font-headline font-bold mb-3">Models Used</h3>
              <div className="space-y-2 text-xs">
                {[
                  { model: 'IndicTrans2', langs: 'EN↔HI/TA/TE/BN/MR' },
                  { model: 'Helsinki-NLP OPUS-MT', langs: 'EN↔FR/DE/ES/ZH' },
                  { model: 'mBERT', langs: 'Multilingual baseline' },
                ].map(m => (
                  <div key={m.model} className="bg-surface-low rounded-lg p-2">
                    <p className="font-bold text-primary">{m.model}</p>
                    <p className="text-on-surface-variant">{m.langs}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}
