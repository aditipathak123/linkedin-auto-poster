import { useEffect, useState } from 'react';
import { Archive, Clock, FileText, Inbox, LayoutDashboard, RotateCcw, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { archivePost, deletePost, getPostHistory, restorePost } from '../services/api';

const statusStyles = {
  published: 'bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-300/20',
  pending: 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/20',
  skipped: 'bg-slate-400/15 text-slate-200 ring-1 ring-slate-300/20',
  archived: 'bg-violet-400/15 text-violet-200 ring-1 ring-violet-300/20',
};

const filters = ['all', 'published', 'pending', 'skipped', 'archived'];

const History = () => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    getPostHistory().then((res) => setPosts(res.data)).catch(console.error);
  }, []);

  const visiblePosts = filter === 'all' ? posts : posts.filter((post) => post.status === filter);

  const handleArchive = async (id) => {
    const response = await archivePost(id);
    setPosts((prev) => prev.map((post) => (post._id === id ? response.data : post)));
    setNotice('Post archived.');
  };

  const handleDelete = async (id) => {
    await deletePost(id);
    setPosts((prev) => prev.filter((post) => post._id !== id));
    setNotice('Post deleted.');
  };

  const handleRestore = async (id) => {
    const response = await restorePost(id);
    setPosts((prev) => prev.map((post) => (post._id === id ? response.data : post)));
    setNotice('Post restored to review queue.');
  };

  return (
    <main className="mesh-bg relative min-h-screen px-6 py-8">
      <div className="aurora" />
      <div className="mx-auto max-w-6xl">
        <section className="dark-panel relative overflow-hidden rounded-[2rem] p-8 text-white fade-up">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="relative">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-teal-200">History</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-normal">Your content timeline, cleanly organized.</h1>
            <p className="mt-4 max-w-2xl leading-7 text-slate-300">
              Track generated drafts, skipped posts, archived items, and published updates in one dark workspace.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="shine inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-teal-300 to-blue-400 px-6 py-3 font-extrabold text-slate-950 shadow-xl shadow-teal-950/20 hover:-translate-y-1"
              >
                <LayoutDashboard size={18} />
                Back to dashboard
              </button>
              {notice && (
                <p className="rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-bold text-slate-100 backdrop-blur">
                  {notice}
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="mt-7">
          <div className="mb-5 flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={[
                  'rounded-full px-4 py-2 text-sm font-extrabold capitalize transition hover:-translate-y-0.5',
                  filter === item
                    ? 'bg-teal-300 text-slate-950 shadow-lg shadow-teal-950/20'
                    : 'border border-white/10 bg-white/8 text-slate-300 hover:bg-white/12 hover:text-white',
                ].join(' ')}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="space-y-5">
          {visiblePosts.map((post, index) => (
            <article key={post._id} className="glass-panel rounded-[1.75rem] p-6 fade-up" style={{ animationDelay: `${index * 60}ms` }}>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className={`w-fit rounded-full px-4 py-2 text-sm font-extrabold ${statusStyles[post.status] || statusStyles.pending}`}>
                  {post.status}
                </span>
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400"><Clock size={16} /> {new Date(post.createdAt).toLocaleString()}</span>
              </div>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-300 to-blue-400 text-slate-950">
                <FileText size={21} />
              </div>
              <p className="whitespace-pre-wrap leading-8 text-slate-200">{post.content}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {post.status !== 'archived' && (
                  <button
                    type="button"
                    onClick={() => handleArchive(post._id)}
                    className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-4 py-2 text-sm font-extrabold text-violet-100 hover:-translate-y-0.5 hover:bg-violet-400/20"
                  >
                    <Archive size={16} />
                    Archive
                  </button>
                )}
                {['skipped', 'archived'].includes(post.status) && (
                  <button
                    type="button"
                    onClick={() => handleRestore(post._id)}
                    className="inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-400/10 px-4 py-2 text-sm font-extrabold text-teal-100 hover:-translate-y-0.5 hover:bg-teal-400/20"
                  >
                    <RotateCcw size={16} />
                    Restore
                  </button>
                )}
                {['skipped', 'archived'].includes(post.status) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(post._id)}
                    className="inline-flex items-center gap-2 rounded-full border border-red-300/20 bg-red-400/10 px-4 py-2 text-sm font-extrabold text-red-100 hover:-translate-y-0.5 hover:bg-red-400/20"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
          </div>

          {visiblePosts.length === 0 && (
            <div className="glass-panel rounded-[1.75rem] p-10 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-300 to-blue-400 text-slate-950">
                <Inbox size={28} />
              </div>
              <h2 className="text-2xl font-extrabold text-white">No posts here</h2>
              <p className="mt-3 text-slate-400">Generate your first weekly post from the dashboard to start building history.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default History;
