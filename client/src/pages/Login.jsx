import { ArrowRight, Bot, ShieldCheck, Sparkles } from 'lucide-react';
import Logo from '../components/Logo';

const Login = () => {
  const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');
  const loginUrl = `${apiUrl}/auth/linkedin`;
  const error = new URLSearchParams(window.location.search).get('error');
  const handleLogin = () => {
    window.location.assign(loginUrl);
  };

  return (
    <main className="mesh-bg relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-14">
      <div className="aurora" />
      <section className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/70 shadow-2xl shadow-slate-900/10 backdrop-blur-xl lg:grid-cols-[0.95fr_1.05fr] fade-up">
        <div className="dark-panel relative min-h-[420px] overflow-hidden rounded-[2rem] p-8 text-white lg:rounded-r-none">
          <div className="absolute -right-16 top-20 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="absolute -bottom-20 left-10 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <Logo size="lg" />
              <div>
                <p className="text-sm text-teal-200">Career Auto Poster</p>
                <h1 className="text-2xl font-bold">AI publishing workspace</h1>
              </div>
            </div>

            <div className="mt-12 space-y-4">
              {[
                ['01', 'Track coding activity across platforms', Bot],
                ['02', 'Generate professional content with Gemini', Sparkles],
                ['03', 'Approve or publish LinkedIn updates', ShieldCheck],
              ].map(([step, label, Icon]) => (
                <div key={step} className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                  <p className="flex items-center gap-2 text-sm font-semibold text-teal-200"><Icon size={17} /> {step}</p>
                  <p className="mt-2 text-lg font-bold">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center p-7 sm:p-10">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <p className="mb-3 inline-flex rounded-full bg-teal-50 px-4 py-2 text-sm font-bold text-teal-700">
                Secure LinkedIn OAuth
              </p>
              <h2 className="text-4xl font-extrabold tracking-normal text-slate-950">Login with LinkedIn</h2>
              <p className="mt-4 leading-7 text-slate-600">
                Connect your account once, then let the agent workflow turn weekly progress into polished posts.
              </p>
            </div>

            {error && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                {decodeURIComponent(error)}
              </div>
            )}

            <button
              type="button"
              onClick={handleLogin}
              className="shine inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-blue-700 via-blue-600 to-teal-500 px-6 py-4 font-bold text-white shadow-2xl shadow-blue-900/20 hover:-translate-y-1"
            >
              Continue with LinkedIn
              <ArrowRight size={18} />
            </button>

            <a href={loginUrl} className="mt-5 block break-all rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-800">
              {loginUrl}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Login;
