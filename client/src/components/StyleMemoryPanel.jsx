import { useEffect, useState } from 'react';
import { BrainCircuit, Database, Sparkles } from 'lucide-react';
import { getStyleMemories, importStyleMemories } from '../services/api';

const StyleMemoryPanel = () => {
  const [memories, setMemories] = useState([]);
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMemories = async () => {
    try {
      const response = await getStyleMemories();
      setMemories(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadMemories();
  }, []);

  const handleImport = async () => {
    const posts = text
      .split(/\n-{3,}\n|\n\n\n+/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (!posts.length) {
      setMessage('Paste at least one old LinkedIn post.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const response = await importStyleMemories(posts);
      setText('');
      setMessage(`${response.data.count} old post style reference(s) imported.`);
      await loadMemories();
    } catch (error) {
      console.error(error);
      setMessage('Could not import style references. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass-panel rounded-[1.75rem] p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Style memory</p>
          <h2 className="mt-1 flex items-center gap-3 text-2xl font-extrabold text-slate-950">
            <BrainCircuit className="text-teal-700" size={27} />
            Old LinkedIn post style
          </h2>
          <p className="mt-3 text-slate-600">
            Paste previous posts so the AI can match your tone, structure, and hashtag habits.
          </p>
        </div>
        <span className="soft-bounce inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-bold text-white">
          <Database size={16} />
          {memories.length}
        </span>
      </div>

      <div className="gradient-border rounded-[1.35rem] bg-white/60 p-1">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Paste one or more old LinkedIn posts here. Separate multiple posts with a blank line or ---"
          className="min-h-40 w-full resize-y rounded-[1.1rem] border-0 bg-white/80 px-4 py-4 leading-7 text-slate-700 outline-none transition focus:bg-white"
        />
      </div>

      <button
        onClick={handleImport}
        disabled={saving}
        className="mt-4 inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-slate-950 to-teal-700 px-6 py-3 font-extrabold text-white shadow-xl shadow-teal-900/15 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
      >
        <Sparkles size={18} />
        {saving ? 'Importing style memory...' : 'Import old posts'}
      </button>

      {message && <p className="mt-4 rounded-2xl bg-slate-100 px-4 py-3 text-sm font-bold text-slate-700">{message}</p>}

      {memories.length > 0 && (
        <div className="mt-5 space-y-3">
          {memories.slice(0, 3).map((memory) => (
            <div key={memory._id} className="rounded-2xl border border-slate-200 bg-white/80 p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
              <p className="line-clamp-3 text-sm leading-6 text-slate-600">{memory.content}</p>
              {memory.tags?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {memory.tags.slice(0, 4).map((tag) => (
                    <span key={tag} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">{tag}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StyleMemoryPanel;
