import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock3, Inbox, RefreshCw, Rocket, Save, Sparkles, WandSparkles, XCircle } from 'lucide-react';
import { getActivity, getPendingPosts, generatePost, approvePost, skipPost, regeneratePost, updatePostContent } from '../services/api';
import ActivitySummary from './ActivitySummary';
import FeedbackCard from './FeedbackCard';
import UploadSection from './UploadSection';
import StyleMemoryPanel from './StyleMemoryPanel';
import ReadinessPanel from './ReadinessPanel';

const pipelineSteps = ['Analyze activity', 'Match style', 'Draft post', 'Review queue'];

const Dashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activity, setActivity] = useState(null);
  const [pending, setPending] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState('');
  const [savingPostId, setSavingPostId] = useState('');
  const [editDrafts, setEditDrafts] = useState({});
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setRefreshing(true);
    try {
      const [activityRes, pendingRes] = await Promise.all([getActivity(), getPendingPosts()]);
      setActivity(activityRes.data);
      setPending(pendingRes.data);
      setEditDrafts(
        pendingRes.data.reduce((drafts, post) => {
          drafts[post._id] = post.content || '';
          return drafts;
        }, {})
      );
      setNotice('');
    } catch (error) {
      console.error(error);
      setNotice('Could not refresh dashboard data. Check your saved usernames and backend connection.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('refresh') === 'activity') {
      loadData();
      navigate('/dashboard', { replace: true });
    }
  }, [location.search, navigate]);

  const handleApprove = async (id) => {
    await approvePost(id);
    setPending((prev) => prev.filter((post) => post._id !== id));
    setNotice('Post published successfully.');
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setNotice('');
    try {
      const response = await generatePost();
      if (response.data.status === 'pending') {
        setPending((prev) => [response.data, ...prev]);
        setNotice('Fresh post generated and ready for review.');
      } else {
        setNotice('Post generated and published automatically.');
      }
      await loadData();
    } catch (error) {
      console.error(error);
      setNotice(error.response?.data?.message || 'Post generation failed. Check Gemini key, platform usernames, and server logs.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSkip = async (id) => {
    await skipPost(id);
    setPending((prev) => prev.filter((post) => post._id !== id));
    setNotice('Post skipped.');
  };

  const handleRegenerate = async (id) => {
    setRegeneratingId(id);
    setNotice('');

    try {
      const response = await regeneratePost(id);
      setPending((prev) => prev.map((post) => (post._id === id ? response.data : post)));
      setEditDrafts((prev) => ({ ...prev, [id]: response.data.content || '' }));
      setNotice('Post regenerated with latest activity.');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Regenerate failed. Check Gemini key and server logs.');
    } finally {
      setRegeneratingId('');
    }
  };

  const handleSaveEdit = async (id) => {
    setSavingPostId(id);
    setNotice('');

    try {
      const response = await updatePostContent(id, editDrafts[id] || '');
      setPending((prev) => prev.map((post) => (post._id === id ? response.data : post)));
      setNotice('Manual edit saved.');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Could not save manual edit.');
    } finally {
      setSavingPostId('');
    }
  };

  return (
    <main className="mesh-bg relative min-h-screen px-6 py-8">
      <div className="aurora" />
      <div className="mx-auto max-w-7xl">
        <section className="dark-panel relative overflow-hidden rounded-[2rem] p-7 text-white fade-up sm:p-9">
          <div className="absolute right-8 top-8 hidden rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-semibold text-teal-100 backdrop-blur md:block">
            <span className="inline-flex items-center gap-2"><Sparkles size={16} /> Agent pipeline online</span>
          </div>
          <div className="max-w-3xl">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.22em] text-teal-200">Dashboard</p>
            <h1 className="text-4xl font-extrabold tracking-normal sm:text-5xl">
              Your weekly developer story, generated from real activity.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              Review coding progress, generate a LinkedIn-ready post, and approve the final version from one focused workspace.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="shine inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-teal-400 to-blue-500 px-7 py-4 font-extrabold text-slate-950 shadow-2xl shadow-teal-950/25 hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {generating ? <Clock3 size={20} className="animate-spin" /> : <Rocket size={20} />}
              {generating ? 'Generating post...' : 'Generate weekly post'}
            </button>
            <button
              type="button"
              onClick={loadData}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-3 rounded-full border border-white/15 bg-white/10 px-6 py-4 font-extrabold text-white backdrop-blur hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Fetching activity...' : 'Refresh activity'}
            </button>
            {notice && (
              <p className="rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-semibold text-slate-100 backdrop-blur">
                {notice}
              </p>
            )}
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {pipelineSteps.map((step, index) => (
              <div
                key={step}
                className="stagger-card rounded-3xl border border-white/10 bg-white/10 p-4 backdrop-blur"
                style={{ animationDelay: `${index * 90}ms` }}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-teal-300 text-sm font-extrabold text-slate-950">
                    {index + 1}
                  </span>
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-300 shadow-[0_0_18px_rgba(94,234,212,0.8)]" />
                </div>
                <p className="font-bold text-white">{step}</p>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-teal-300 to-blue-300" style={{ width: `${55 + index * 12}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-7 fade-up-delay-1">
          <ActivitySummary activity={activity} />
        </section>

        <section className="mt-7">
          <ReadinessPanel activity={activity} pendingCount={pending.length} />
        </section>

        <section className="mt-7 grid gap-7 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-7">
            <UploadSection />
            <StyleMemoryPanel />
          </div>

          <div className="glass-panel rounded-[1.75rem] p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Review queue</p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-950">Pending posts</h2>
              </div>
              <span className="rounded-full bg-slate-950 px-4 py-2 text-sm font-bold text-white">{pending.length}</span>
            </div>

            {pending.length === 0 && (
              <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
                <div className="soft-bounce mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-400 via-blue-500 to-violet-500 text-white shadow-xl shadow-blue-900/15">
                  <Inbox size={28} />
                </div>
                <h3 className="text-xl font-extrabold text-slate-950">No pending posts yet</h3>
                <p className="mt-3 text-slate-600">
                  Generate a weekly post once your coding usernames are saved in settings.
                </p>
              </div>
            )}

            <div className="space-y-5">
              {pending.map((post) => (
                <div key={post._id} className="rounded-[1.5rem] border border-white/10 bg-slate-950/60 p-5 shadow-xl shadow-black/10">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <p className="text-sm font-extrabold uppercase tracking-wider text-teal-200">Generated draft</p>
                    <span className="rounded-full border border-amber-300/20 bg-amber-400/15 px-3 py-1 text-sm font-extrabold text-amber-100">Pending</span>
                  </div>
                  <textarea
                    value={editDrafts[post._id] ?? post.content ?? ''}
                    onChange={(event) => setEditDrafts((prev) => ({ ...prev, [post._id]: event.target.value }))}
                    className="min-h-72 w-full resize-y rounded-[1.25rem] border border-white/10 bg-slate-950/80 px-4 py-4 text-[15px] font-semibold leading-8 text-slate-100 outline-none transition focus:border-teal-300/50 focus:ring-4 focus:ring-teal-300/10"
                  />
                  <FeedbackCard score={post.feedbackScore} message={post.feedbackMessage} />
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <button
                      onClick={() => handleSaveEdit(post._id)}
                      disabled={savingPostId === post._id}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 px-5 py-3 font-bold text-white shadow-lg shadow-teal-900/15 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {savingPostId === post._id ? <Clock3 size={18} className="animate-spin" /> : <Save size={18} />}
                      {savingPostId === post._id ? 'Saving...' : 'Save edit'}
                    </button>
                    <button
                      onClick={() => handleRegenerate(post._id)}
                      disabled={regeneratingId === post._id}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-3 font-bold text-white shadow-lg shadow-violet-900/15 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {regeneratingId === post._id ? <Clock3 size={18} className="animate-spin" /> : <WandSparkles size={18} />}
                      {regeneratingId === post._id ? 'Regenerating...' : 'Regenerate'}
                    </button>
                    <button onClick={() => handleApprove(post._id)} className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3 font-bold text-white shadow-lg shadow-emerald-900/15 hover:-translate-y-0.5 hover:bg-emerald-700">
                      <CheckCircle2 size={18} />
                      Approve and publish
                    </button>
                    <button onClick={() => handleSkip(post._id)} className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-100 px-5 py-3 font-bold text-slate-700 hover:-translate-y-0.5 hover:bg-slate-200">
                      <XCircle size={18} />
                      Skip
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Dashboard;
