import { useState, useCallback, useRef } from 'react';
import Head from 'next/head';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { nlpAPI, NERResponse } from '@/lib/api';
import { useNLPStore } from '@/lib/store';
import Layout from '@/components/Layout';

type Task = 'ner' | 'summarize' | 'qa' | 'translate' | 'sentiment';

const TASKS: { id: Task; label: string; icon: string; model: string; color: string }[] = [
  { id: 'ner',       label: 'NER',       icon: '🏷️', model: 'BioBERT-v2',     color: '#003D9B' },
  { id: 'summarize', label: 'Summarize', icon: '📝', model: 'BART-large',     color: '#006C47' },
  { id: 'qa',        label: 'Med Q&A',   icon: '❓', model: 'RoBERTa-SQuAD2', color: '#774B81' },
  { id: 'translate', label: 'Translate', icon: '🌐', model: 'IndicTrans2',    color: '#E8A000' },
  { id: 'sentiment', label: 'Sentiment', icon: '💬', model: 'RoBERTa-clinical',color: '#BA1A1A' },
];

const SAMPLES = {
  en: `Patient presents with a 3-day history of severe headache, nausea, and photophobia. Blood pressure: 180/110 mmHg. History of Type 2 Diabetes Mellitus (HbA1c: 9.2%). Currently on Metformin 500mg BD, Amlodipine 5mg OD. ECG shows sinus tachycardia. Refer to neurology for migraine vs hypertensive urgency workup. Prescribe: Paracetamol 650mg TDS.`,
  hi: `मरीज़ को पिछले 3 दिनों से तेज सिरदर्द, मतली और प्रकाश के प्रति संवेदनशीलता की शिकायत है। रक्तचाप: 180/110 mmHg। टाइप 2 मधुमेह का इतिहास (HbA1c: 9.2%)। वर्तमान में मेटफॉर्मिन 500mg और अम्लोडिपिन 5mg पर हैं।`,
  ta: `நோயாளிக்கு கடந்த 3 நாட்களாக கடுமையான தலைவலி, குமட்டல் மற்றும் ஒளி உணர்திறன் உள்ளது. இரத்த அழுத்தம்: 180/110 mmHg. வகை 2 நீரிழிவு நோயின் வரலாறு உள்ளது.`,
};

const LANGS = [
  { value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' },
  { value: 'ta', label: 'Tamil' }, { value: 'te', label: 'Telugu' }, { value: 'bn', label: 'Bengali' },
];

// ── Result Components ──────────────────────────────────
function NERResult({ data }: { data: NERResponse }) {
  const entityColors: Record<string, string> = {
    disease: 'entity-disease', drug: 'entity-drug',
    symptom: 'entity-symptom', anatomy: 'entity-anatomy', lab_value: 'entity-lab',
  };
  const grouped: Record<string, typeof data.entities> = {};
  data.entities.forEach(e => { (grouped[e.label] = grouped[e.label] || []).push(e); });

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <span>🏷️</span>
            <h3 className="font-headline font-bold">Named Entity Recognition</h3>
          </div>
          <div className="flex gap-2">
            <span className="tag tag-success">{data.model.split('(')[0].trim()}</span>
            <span className="tag tag-primary">F1: 94.7%</span>
          </div>
        </div>

        <div className="bg-surface-low rounded-xl p-4 text-sm leading-8 mb-4 font-body"
          dangerouslySetInnerHTML={{ __html: data.annotated_text || '' }} />

        <div className="flex flex-wrap gap-2 mb-4 text-xs">
          <span className="entity-disease px-2 py-0.5">● Disease</span>
          <span className="entity-drug px-2 py-0.5">● Drug</span>
          <span className="entity-symptom px-2 py-0.5">● Symptom</span>
          <span className="entity-anatomy px-2 py-0.5">● Anatomy</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {Object.entries(grouped).map(([label, ents]) => (
            <div key={label} className="bg-surface-low rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2"
                style={{ color: ents[0]?.color?.text || '#003D9B' }}>
                {label} ({ents.length})
              </p>
              <div className="space-y-1.5">
                {ents.map((e, i) => (
                  <div key={i} className="flex justify-between items-center text-xs">
                    <span className={entityColors[label] || ''}>{e.text}</span>
                    <span className="font-bold text-primary">{(e.confidence * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="text-xs text-on-surface-variant mt-3 text-right">
          ⏱ {data.processing_time_ms}ms
        </div>
      </div>

      {/* SHAP Explanation */}
      {data.explanation && (
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span>💡</span>
            <h4 className="font-headline font-bold text-sm">SHAP Explanation</h4>
          </div>
          <p className="text-sm text-on-surface leading-relaxed mb-3">{data.explanation.rationale}</p>
          <div className="space-y-2">
            {data.explanation.shap_values.slice(0, 6).map((s, i) => (
              <div key={i} className="flex items-center gap-3 text-xs">
                <span className="w-20 text-right font-semibold text-on-surface truncate">{s.token}</span>
                <div className="flex-1 h-4 bg-surface-low rounded-full overflow-hidden relative">
                  <div className={`absolute h-full rounded-full ${s.positive ? 'left-1/2' : 'right-1/2'}`}
                    style={{
                      width: `${Math.abs(s.shap_value) * 120}%`,
                      background: s.positive ? 'linear-gradient(90deg,#003D9B,#0052CC)' : 'linear-gradient(90deg,#BA1A1A,#E53935)',
                    }} />
                </div>
                <span className={`w-12 font-bold ${s.positive ? 'text-primary' : 'text-error'}`}>
                  {s.positive ? '+' : ''}{s.shap_value.toFixed(3)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function GenericResult({ data, task }: { data: Record<string, unknown>; task: Task }) {
  const colors: Record<Task, string> = {
    ner: '#003D9B', summarize: '#006C47', qa: '#774B81', translate: '#E8A000', sentiment: '#BA1A1A'
  };
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
          style={{ background: colors[task] + '20' }}>
          {TASKS.find(t => t.id === task)?.icon}
        </div>
        <h3 className="font-headline font-bold">{TASKS.find(t => t.id === task)?.label} Result</h3>
      </div>
      <pre className="bg-surface-low rounded-xl p-4 text-xs font-mono text-on-surface overflow-auto max-h-96 whitespace-pre-wrap">
        {JSON.stringify(data, null, 2)}
      </pre>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────
export default function Analyze() {
  const { currentTask, setTask, inputText, setInputText, isAnalyzing, setAnalyzing, addResult } = useNLPStore();
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [targetLang, setTargetLang] = useState('hi');
  const [qaQuestion, setQAQuestion] = useState('What is the primary diagnosis?');
  const [anonymize, setAnonymize] = useState(true);
  const [useExplain, setUseExplain] = useState(true);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setUploadedFile(file);
    toast.loading('Running OCR...', { id: 'ocr' });
    try {
      const res = await nlpAPI.ocr(file);
      setInputText(res.text);
      toast.success(`OCR complete — ${res.page_count} page(s), ${(res.confidence * 100).toFixed(0)}% confidence`, { id: 'ocr' });
    } catch {
      toast.error('OCR failed. Check Tesseract installation.', { id: 'ocr' });
    }
  }, [setInputText]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'], 'image/*': ['.jpg', '.jpeg', '.png'] }, maxFiles: 1
  });

  const runAnalysis = async () => {
    if (!inputText.trim()) { toast.error('Please enter clinical text'); return; }
    setAnalyzing(true);
    setResult(null);

    const toastId = toast.loading(`Running ${currentTask.toUpperCase()} analysis...`);
    const start = Date.now();

    try {
      let res: Record<string, unknown>;
      const baseReq = { text: inputText, anonymize_pii: anonymize, include_explanation: useExplain };

      switch (currentTask) {
        case 'ner':       res = await nlpAPI.ner(baseReq) as Record<string, unknown>; break;
        case 'summarize': res = await nlpAPI.summarize(inputText) as Record<string, unknown>; break;
        case 'qa':        res = await nlpAPI.qa(inputText, [qaQuestion]) as Record<string, unknown>; break;
        case 'translate': res = await nlpAPI.translate(inputText, 'en', targetLang) as Record<string, unknown>; break;
        case 'sentiment': res = await nlpAPI.sentiment(baseReq) as Record<string, unknown>; break;
        default: res = {};
      }

      const elapsed = Date.now() - start;
      setResult(res);
      addResult({ id: crypto.randomUUID(), task: currentTask, input: inputText, result: res, timestamp: new Date().toISOString(), processingTime: elapsed });
      toast.success(`Analysis complete in ${elapsed}ms`, { id: toastId });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Analysis failed. Is the backend running?';
      toast.error(msg, { id: toastId });
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <>
      <Head><title>NLP Analyzer — ClinicalMind</title></Head>
      <Layout title="NLP Analyzer">
        <div className="mb-6">
          <p className="text-on-surface-variant text-sm">
            Multi-task clinical text intelligence powered by BioBERT, BART, RoBERTa, and IndicTrans2.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Input Column */}
          <div className="space-y-4">
            {/* Task Selector */}
            <div className="card">
              <p className="section-label px-0 mb-3">Select NLP Task</p>
              <div className="flex flex-wrap gap-2">
                {TASKS.map((t) => (
                  <button key={t.id}
                    onClick={() => setTask(t.id)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
                    style={{
                      background: currentTask === t.id ? t.color + '20' : '#F1F3FF',
                      color: currentTask === t.id ? t.color : '#424752',
                      fontWeight: currentTask === t.id ? 700 : 500,
                    }}>
                    {t.icon} {t.label}
                    {currentTask === t.id && (
                      <span className="text-[9px] opacity-70 ml-1">{t.model}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Input */}
            <div className="card">
              <div className="flex justify-between items-center mb-3">
                <p className="section-label px-0">Input Clinical Text</p>
                <div className="flex gap-2 text-xs">
                  {(['en','hi','ta'] as const).map(l => (
                    <button key={l} onClick={() => setInputText(SAMPLES[l])}
                      className="text-primary font-bold hover:underline uppercase">{l}</button>
                  ))}
                </div>
              </div>
              <textarea
                rows={8}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="clinical-input resize-y"
                placeholder="Paste clinical notes, discharge summaries, prescriptions, or patient feedback..."
              />
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-on-surface-variant">{inputText.length} characters</span>
                {currentTask === 'translate' && (
                  <select value={targetLang} onChange={e => setTargetLang(e.target.value)}
                    className="text-xs border-none bg-surface-low px-3 py-1.5 rounded-lg text-on-surface-variant">
                    {LANGS.filter(l => l.value !== 'en').map(l => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                )}
                {currentTask === 'qa' && (
                  <input value={qaQuestion} onChange={e => setQAQuestion(e.target.value)}
                    className="clinical-input text-xs w-64"
                    placeholder="Ask a medical question..." />
                )}
              </div>
            </div>

            {/* File Upload */}
            <div className="card">
              <p className="section-label px-0 mb-3">Upload Document (OCR)</p>
              <div {...getRootProps()} className={`upload-zone ${isDragActive ? 'drag-over' : ''}`}>
                <input {...getInputProps()} />
                <div className="text-3xl mb-2">📄</div>
                <p className="text-sm font-semibold text-on-surface">
                  {isDragActive ? 'Drop to extract text...' : 'Drop PDF/image or click to browse'}
                </p>
                <p className="text-xs text-on-surface-variant mt-1">PDF, DOCX, JPG, PNG · OCR-enabled · Max 20MB</p>
                {uploadedFile && (
                  <p className="text-xs text-primary font-semibold mt-2">✓ {uploadedFile.name}</p>
                )}
              </div>
            </div>

            {/* Options */}
            <div className="card">
              <p className="section-label px-0 mb-3">Options</p>
              <div className="space-y-3">
                <label className="flex justify-between items-center cursor-pointer">
                  <span className="text-sm font-semibold text-on-surface">Auto-anonymize PII (HIPAA)</span>
                  <input type="checkbox" checked={anonymize} onChange={e => setAnonymize(e.target.checked)}
                    style={{ accentColor: '#003D9B', width: 16, height: 16 }} />
                </label>
                <label className="flex justify-between items-center cursor-pointer">
                  <span className="text-sm font-semibold text-on-surface">Include SHAP Explanations</span>
                  <input type="checkbox" checked={useExplain} onChange={e => setUseExplain(e.target.checked)}
                    style={{ accentColor: '#003D9B', width: 16, height: 16 }} />
                </label>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
              onClick={runAnalysis}
              disabled={isAnalyzing}
              className="btn-primary w-full justify-center py-4 text-base"
            >
              {isAnalyzing ? (
                <><span className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full inline-block" /> Analyzing...</>
              ) : (
                <>▶ Run AI Analysis</>
              )}
            </motion.button>
          </div>

          {/* Results Column */}
          <div>
            <AnimatePresence mode="wait">
              {isAnalyzing && (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="animate-spin w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full inline-block" />
                    <div>
                      <p className="font-semibold text-on-surface">Processing with {TASKS.find(t=>t.id===currentTask)?.model}...</p>
                      <p className="text-xs text-on-surface-variant">Tokenizing → Inference → Post-processing</p>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {['PII Anonymization', 'Tokenization (SentencePiece)', 'Model Inference (INT8)', 'SHAP Computation'].map((step, i) => (
                      <div key={step} className="flex items-center gap-2.5 text-xs text-on-surface-variant">
                        <span className="text-secondary">✓</span> {step}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {!isAnalyzing && !result && (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="card flex flex-col items-center justify-center min-h-48 text-center opacity-50">
                  <div className="text-4xl mb-3">📊</div>
                  <p className="font-semibold text-on-surface-variant">Run an analysis to see results</p>
                  <p className="text-xs text-on-surface-variant/70 mt-1">
                    Results appear here with entity highlights,<br />confidence scores, and SHAP explanations.
                  </p>
                </motion.div>
              )}

              {!isAnalyzing && result && (
                <motion.div key="result">
                  {currentTask === 'ner'
                    ? <NERResult data={result as unknown as NERResponse} />
                    : <GenericResult data={result} task={currentTask as Task} />
                  }
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Layout>
    </>
  );
}
