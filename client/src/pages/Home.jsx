import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, CalendarClock, CheckCircle2, Code2, FolderGit2, Sparkles, UploadCloud } from 'lucide-react';
import Logo from '../components/Logo';

const activityCards = [
  { label: 'Activity signals', value: 'Connected from your profiles', tone: 'from-slate-900 to-teal-700', icon: FolderGit2 },
  { label: 'Coding progress', value: 'Mapped into achievements', tone: 'from-amber-500 to-orange-500', icon: Code2 },
  { label: 'Style memory', value: 'Learns from imported posts', tone: 'from-violet-600 to-fuchsia-500', icon: Sparkles },
];

const workflow = [
  { label: 'Analyze', icon: Bot },
  { label: 'Generate', icon: Sparkles },
  { label: 'Optimize', icon: CheckCircle2 },
  { label: 'Publish', icon: CalendarClock },
];

const Home = () => {
  const navigate = useNavigate();

  return (
    <main className="mesh-bg relative min-h-[calc(100vh-1px)] overflow-hidden px-6 pb-16 pt-8">
      <div className="aurora" />
      <nav className="gradient-border mx-auto flex max-w-7xl items-center justify-between rounded-full bg-white/70 px-5 py-3 shadow-sm backdrop-blur-xl fade-up">
        <div className="flex items-center gap-3">
          <Logo size="md" />
          <span className="font-semibold text-slate-950">Career Auto Poster</span>
        </div>
        <button
          onClick={() => navigate('/login')}
          className="rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Login
        </button>
      </nav>

      <section className="mx-auto grid max-w-7xl gap-10 pb-6 pt-14 lg:grid-cols-[1.03fr_0.97fr] lg:items-center lg:pt-20">
        <div className="fade-up-delay-1">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/75 px-4 py-2 text-sm font-semibold text-teal-800 shadow-sm backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-teal-500 shadow-[0_0_18px_rgba(20,184,166,0.85)]" />
            Agentic AI for developer visibility
          </div>
          <h1 className="max-w-4xl text-5xl font-extrabold leading-[1.02] tracking-normal text-slate-950 sm:text-6xl lg:text-7xl">
            Build a living portfolio from your real coding progress.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Connect your profiles, import your writing style, generate posts with Gemini and LangChain, then review or publish from one polished workspace.
          </p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <button
              onClick={() => navigate('/login')}
              className="shine inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-slate-950 via-slate-800 to-teal-700 px-8 py-4 font-bold text-white shadow-2xl shadow-teal-900/20 hover:-translate-y-1"
            >
              Start with LinkedIn
              <ArrowRight size={18} />
            </button>
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center justify-center gap-3 rounded-full border border-slate-300 bg-white/70 px-8 py-4 font-bold text-slate-800 shadow-sm backdrop-blur hover:-translate-y-1 hover:border-teal-300 hover:text-teal-800"
            >
              <UploadCloud size={18} />
              View workflow
            </button>
          </div>

          <div className="mt-10 grid max-w-2xl grid-cols-3 gap-3">
            {workflow.map((step, index) => {
              const Icon = step.icon;
              return (
              <div key={step.label} className="glass-panel rounded-2xl px-4 py-3 text-center" style={{ animationDelay: `${index * 90}ms` }}>
                <Icon className="mx-auto mb-2 text-teal-700" size={20} />
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Agent {index + 1}</p>
                <p className="mt-1 font-bold text-slate-950">{step.label}</p>
              </div>
              );
            })}
          </div>
        </div>

        <div className="relative space-y-5 fade-up-delay-2">
          <div className="absolute left-7 top-8 h-24 w-24 rounded-full border border-teal-300/40 orbital">
            <div className="absolute -right-2 top-8 h-4 w-4 rounded-full bg-teal-300 shadow-[0_0_22px_rgba(94,234,212,0.9)]" />
          </div>
          <div className="absolute bottom-16 right-6 h-28 w-28 rounded-full border border-blue-300/40 orbital" style={{ animationDuration: '24s' }}>
            <div className="absolute left-4 top-0 h-4 w-4 rounded-full bg-blue-300 shadow-[0_0_22px_rgba(147,197,253,0.9)]" />
          </div>

          <div className="dark-panel scan-line relative rounded-[2rem] p-6 text-white">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-teal-200">Weekly intelligence</p>
                <h2 className="mt-1 text-2xl font-bold">Post generation cockpit</h2>
              </div>
              <div className="pulse-ring">
                <div className="relative h-3 w-3 rounded-full bg-teal-300" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {activityCards.map((card, index) => {
                const Icon = card.icon;
                return (
                <div key={card.label} className="rounded-3xl border border-white/10 bg-white/8 p-4 backdrop-blur float-medium" style={{ animationDelay: `${index * 0.35}s` }}>
                  <div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${card.tone} shadow-lg`}>
                    <Icon size={22} />
                  </div>
                  <p className="text-sm font-semibold text-slate-300">{card.label}</p>
                  <p className="mt-2 min-h-12 text-base font-bold leading-6">{card.value}</p>
                </div>
                );
              })}
            </div>
            <div className="gradient-border mt-6 overflow-hidden rounded-3xl bg-white/5 p-2">
              <img src="/ai-dashboard-visual.png" alt="AI dashboard visual" className="h-56 w-full rounded-[1.25rem] object-cover" />
            </div>
            <div className="mt-6 rounded-3xl border border-white/10 bg-white/95 p-5 text-slate-900 shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-bold">Generated post preview</p>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">Review</span>
              </div>
              <div className="typing-bars mb-4 flex flex-col gap-2 text-teal-600">
                <span />
                <span />
                <span />
              </div>
              <div className="space-y-3">
                <div className="h-3 w-11/12 rounded-full bg-slate-200" />
                <div className="h-3 w-9/12 rounded-full bg-slate-200" />
                <div className="h-3 w-10/12 rounded-full bg-slate-200" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Style matched', 'Agent optimized', 'Review ready'].map((tag) => (
                  <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">{tag}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-panel relative rounded-3xl p-5 shadow-2xl sm:ml-auto sm:w-80 float-slow">
            <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">Automation status</p>
            <div className="mt-4 space-y-3">
              {['Activity analyzed', 'Post optimized', 'Awaiting approval'].map((item) => (
                <div key={item} className="flex items-center justify-between rounded-2xl bg-white/70 px-4 py-3">
                  <span className="font-semibold text-slate-700">{item}</span>
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Home;
