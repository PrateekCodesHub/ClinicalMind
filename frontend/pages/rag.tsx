import { useState } from 'react';
import Head from 'next/head';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { ragAPI } from '@/lib/api';
import Layout from '@/components/Layout';

const SAMPLE_QUERIES = [
  'What are the standard treatment protocols for Type 2 Diabetes with hypertension?',
  'Drug interactions between Metformin and Amlodipine in elderly patients',
  'Clinical management of hypertensive urgency with migraine presentation',
  'HbA1c target ranges for diabetic patients with cardiovascular risk',
];

const KB_STATS = [
  { name: 'PubMed Abstracts', docs: '2,400,000', status: 'active', color: '#003D9B' },
  { name: 'MIMIC-III Clinical Notes', docs: '58,976', status: 'active', color: '#006C47' },
  { name: 'DrugBank + UMLS', docs: '14,200', status: 'active', color: '#774B81' },
  { name: 'IndicMedical Corpus', docs: '320,000', status: 'syncing', color: '#E8A000' },
];

export default function RAGPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    query: string; answer: string | null;
    sources: { text: string; source: string; similarity: number }[];
    processing_time_ms: number;
  } | null>(null);

  const runQuery = async () => {
    if (!query.trim()) { toast.error('Enter a clinical query'); return; }
    setLoading(true);
    setResult(null);
    const id = toast.loading('Searching knowledge base...');
    try {
      const res = await ragAPI.query(query);
      setResult(res);
      toast.success(`Retrieved ${res.sources.length} sources in ${res.processing_time_ms.toFixed(0)}ms`, { id });
    } catch {
      toast.error('RAG query failed. Is the backend running?', { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head><title>RAG Pipeline — ClinicalMind</title></Head>
      <Layout title="RAG Pipeline">
        <p className="text-on-surface-variant text-sm mb-6">
          Retrieval-Augmented Generation over PubMed, MIMIC-III, and DrugBank using FAISS vector search.
        </p>

        <div className="grid grid-cols-3 gap-6">
          {/* Left: Query */}
          <div className="col-span-2 space-y-4">
            <div className="card">
              <p className="section-label px-0 mb-3">Clinical Query</p>
              <textarea
                rows={4}
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="clinical-input resize-none"
                placeholder="Ask a clinical question — drug interactions, treatment protocols, diagnostic criteria..."
              />
              <div className="flex flex-wrap gap-2 mt-3">
                {SAMPLE_QUERIES.map((q, i) => (
                  <button key={i} onClick={() => setQuery(q)}
                    className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary font-semibold hover:bg-primary/20 transition-colors">
                    {q.slice(0, 40)}…
                  </button>
                ))}
              </div>
              <motion.button
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                onClick={runQuery} disabled={loading}
                className="btn-primary w-full justify-center mt-4"
              >
                {loading ? (
                  <><span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block" /> Searching...</>
                ) : '🔍 Search Knowledge Base'}
              </motion.button>
            </div>

            <AnimatePresence>
              {result && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  {result.answer && (
                    <div className="card border-l-4" style={{ borderLeftColor: '#003D9B' }}>
                      <div className="flex items-center gap-2 mb-3">
                        <span>🤖</span>
                        <h3 className="font-headline font-bold">Generated Answer</h3>
                        <span className="tag tag-primary ml-auto">FAISS + GPT-4o</span>
                      </div>
                      <p className="text-sm leading-relaxed text-on-surface">{result.answer}</p>
                      <p className="text-xs text-on-surface-variant mt-3">⏱ {result.processing_time_ms.toFixed(0)}ms</p>
                    </div>
                  )}

                  <div className="card">
                    <h3 className="font-headline font-bold mb-4">📄 Retrieved Sources ({result.sources.length})</h3>
                    <div className="space-y-3">
                      {result.sources.map((src, i) => (
                        <div key={i} className="bg-surface-low rounded-xl p-4">
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-xs font-bold text-primary">{src.source}</span>
                            <span className="tag tag-success">{(src.similarity * 100).toFixed(1)}% match</span>
                          </div>
                          <p className="text-sm text-on-surface leading-relaxed">{src.text}</p>
                          <div className="mt-2 conf-track">
                            <div className="conf-bar" style={{ width: `${src.similarity * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!result && !loading && (
              <div className="card flex flex-col items-center justify-center min-h-48 text-center opacity-50">
                <div className="text-4xl mb-3">🔍</div>
                <p className="font-semibold text-on-surface-variant">Ask a clinical question</p>
                <p className="text-xs text-on-surface-variant/70 mt-1">Sources from PubMed, MIMIC-III & DrugBank appear here</p>
              </div>
            )}
          </div>

          {/* Right: KB Status */}
          <div className="space-y-4">
            <div className="card">
              <h3 className="font-headline font-bold mb-4">Knowledge Bases</h3>
              <div className="space-y-3">
                {KB_STATS.map((kb) => (
                  <div key={kb.name} className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-on-surface">{kb.name}</p>
                      <p className="text-xs text-on-surface-variant">{kb.docs} docs</p>
                    </div>
                    <span className={`tag ${kb.status === 'active' ? 'tag-success' : 'tag-warning'}`}>
                      {kb.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="font-headline font-bold mb-4">Pipeline</h3>
              {['Query Embedding', 'FAISS Search', 'Re-ranking', 'GPT-4o Generation'].map((step, i) => (
                <div key={step} className="flex items-center gap-3 mb-3">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: '#003D9B' }}>{i + 1}</div>
                  <span className="text-sm text-on-surface">{step}</span>
                </div>
              ))}
            </div>

            <div className="card">
              <h3 className="font-headline font-bold mb-3">Index Stats</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-on-surface-variant">Model</span><span className="font-semibold">all-MiniLM-L6-v2</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Dimensions</span><span className="font-semibold">384</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Similarity</span><span className="font-semibold">Cosine (IP)</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Top-K</span><span className="font-semibold">5</span></div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}
