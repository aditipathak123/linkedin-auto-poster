import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, CheckCircle2, ChefHat, Code2, FolderGit2, GitPullRequest, Save, Settings2, TimerReset, Trash2, Wifi } from 'lucide-react';
import { getMe, testPlatformActivity, updateSettings } from '../services/api';

const platformFields = [
  {
    label: 'GitHub',
    platform: 'github',
    key: 'githubUsername',
    accent: 'from-slate-950 via-slate-800 to-teal-600',
    glow: 'shadow-teal-900/15',
    icon: FolderGit2,
    placeholder: 'Username or https://github.com/username',
  },
  {
    label: 'LeetCode',
    platform: 'leetcode',
    key: 'leetcodeUsername',
    accent: 'from-amber-400 via-orange-500 to-rose-500',
    glow: 'shadow-orange-900/15',
    icon: Code2,
    placeholder: 'Username or https://leetcode.com/u/username',
  },
  {
    label: 'Codeforces',
    platform: 'codeforces',
    key: 'codeforcesHandle',
    accent: 'from-blue-700 via-cyan-500 to-teal-400',
    glow: 'shadow-blue-900/15',
    icon: GitPullRequest,
    placeholder: 'Handle or https://codeforces.com/profile/handle',
  },
  {
    label: 'CodeChef',
    platform: 'codechef',
    key: 'codechefUsername',
    accent: 'from-purple-700 via-fuchsia-500 to-pink-500',
    glow: 'shadow-purple-900/15',
    icon: ChefHat,
    placeholder: 'Username or https://www.codechef.com/users/username',
  },
];

const additionalPlatforms = [
  { label: 'HackerRank', key: 'hackerrankUsername' },
  { label: 'GeeksforGeeks', key: 'gfgUsername' },
  { label: 'AtCoder', key: 'atcoderUsername' },
  { label: 'Kaggle', key: 'kaggleUsername' },
];

const scheduleLabel = import.meta.env.VITE_WEEKLY_JOB_LABEL || 'Configured weekly schedule';
const timezoneOptions = ['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London'];

const Settings = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [platform, setPlatform] = useState('');
  const [form, setForm] = useState({});
  const [message, setMessage] = useState('');
  const [platformStatus, setPlatformStatus] = useState({});
  const [testingKey, setTestingKey] = useState('');
  const [savingKey, setSavingKey] = useState('');

  useEffect(() => {
    getMe().then((res) => {
      setUser(res.data);
      setForm(res.data);
    }).catch(console.error);
  }, []);

  const handleUpdate = async (nextForm = form, options = {}) => {
    try {
      setSavingKey(options.savingKey || 'all');
      const response = await updateSettings(nextForm);
      if (response.data.user) {
        setUser(response.data.user);
        setForm(response.data.user);
      }
      setMessage('Settings updated successfully.');

      if (options.goDashboard) {
        navigate('/dashboard?refresh=activity');
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Settings update failed.');
      throw error;
    } finally {
      setSavingKey('');
    }
  };

  const handleSavePlatform = async (key) => {
    await handleUpdate(form, { savingKey: key });
  };

  const handleRemovePlatform = async (item) => {
    const nextForm = { ...form, [item.key]: '' };
    setForm(nextForm);
    setPlatformStatus((prev) => ({
      ...prev,
      [item.key]: `${item.label} removed. This platform will not be fetched now.`,
    }));
    await handleUpdate(nextForm, { savingKey: item.key });
  };

  const buildStatusMessage = (item, response) => {
    const activity = response.data.activity || {};

    if (item.platform === 'github') {
      return `Connected: ${response.data.username}. Commits: ${activity.commits || 0}, PRs: ${activity.prs || 0}.`;
    }

    if (item.platform === 'leetcode') {
      return `Connected: ${response.data.username}. Last 7 days solved: ${activity.solved || 0}.`;
    }

    if (item.platform === 'codeforces') {
      return `Connected: ${response.data.username}. Rating: ${activity.rating ?? 'N/A'}, solved: ${activity.problemsSolved || 0}.`;
    }

    return `Connected: ${response.data.username}. Rating: ${activity.rating ?? 'N/A'}, stars: ${activity.stars ?? 'N/A'}.`;
  };

  const handleTestPlatform = async (item) => {
    const value = form[item.key] || '';

    if (!value.trim()) {
      setPlatformStatus((prev) => ({
        ...prev,
        [item.key]: `${item.label} username ya profile URL pehle add karo.`,
      }));
      return;
    }

    setTestingKey(item.key);
    setPlatformStatus((prev) => ({ ...prev, [item.key]: '' }));

    try {
      const response = await testPlatformActivity(item.platform, value);
      const nextForm = { ...form, [item.key]: response.data.username };
      setForm(nextForm);
      setPlatformStatus((prev) => ({
        ...prev,
        [item.key]: buildStatusMessage(item, response),
      }));
      await handleUpdate(nextForm, { savingKey: item.key });
    } catch (error) {
      setPlatformStatus((prev) => ({
        ...prev,
        [item.key]: error.response?.data?.message || `${item.label} fetch failed. Username/profile URL check karo.`,
      }));
    } finally {
      setTestingKey('');
    }
  };

  return (
    <main className="mesh-bg relative min-h-screen px-6 py-8">
      <div className="aurora" />
      <div className="mx-auto max-w-7xl">
        <section className="dark-panel relative overflow-hidden rounded-[2rem] p-8 text-white fade-up">
          <div className="absolute right-8 top-8 hidden rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-bold text-teal-100 backdrop-blur md:flex md:items-center md:gap-2">
            <Wifi size={16} />
            Live source setup
          </div>
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-teal-200">Settings</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-normal">Connect the activity sources that power your posts.</h1>
          <p className="mt-4 max-w-2xl leading-7 text-slate-300">
            Save handles once, then let the weekly agent pipeline collect progress and turn it into review-ready content.
          </p>
        </section>

        <div className="mt-7 grid gap-7 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="glass-panel rounded-[1.75rem] p-6">
            <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Connected platforms</p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-950">Activity profiles</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {platformFields.map((item) => {
                const Icon = item.icon;
                return (
                <div key={item.key} className="hover-lift group relative overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white p-5 shadow-sm">
                  <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.accent}`} />
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-white shadow-lg ${item.glow} transition duration-300 group-hover:scale-110`}>
                    <Icon size={22} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-extrabold text-slate-950">{item.label}</p>
                    <span className="readable-chip rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide">
                      URL / username
                    </span>
                  </div>
                  {user?.[item.key] && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-400/15 px-2.5 py-1 text-xs font-extrabold text-emerald-200">
                      <CheckCircle2 size={13} />
                      Saved
                    </p>
                  )}
                  <input
                    value={form[item.key] || ''}
                    onChange={(event) => setForm({ ...form, [item.key]: event.target.value })}
                    placeholder={item.placeholder}
                    className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-teal-400 focus:bg-white"
                  />
                  <div className="mt-3 space-y-2">
                    <button
                      type="button"
                      onClick={() => handleTestPlatform(item)}
                      disabled={testingKey === item.key || savingKey === item.key}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r ${item.accent} px-4 py-2.5 text-sm font-extrabold text-white shadow-lg ${item.glow} hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                      <Wifi size={15} />
                      {testingKey === item.key || savingKey === item.key ? 'Testing and saving...' : `Test & save ${item.label}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSavePlatform(item.key)}
                      disabled={savingKey === item.key}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-slate-900/10 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      <Save size={15} />
                      {savingKey === item.key ? 'Saving...' : `Save ${item.label}`}
                    </button>
                    {(form[item.key] || user?.[item.key]) && (
                      <button
                        type="button"
                        onClick={() => handleRemovePlatform(item)}
                        disabled={savingKey === item.key || testingKey === item.key}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-rose-300/40 bg-rose-500/10 px-4 py-2.5 text-sm font-extrabold text-rose-100 shadow-lg shadow-rose-950/10 hover:-translate-y-0.5 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <Trash2 size={15} />
                        Remove {item.label}
                      </button>
                    )}
                    {platformStatus[item.key] && (
                      <p className="rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-extrabold text-slate-100">
                        {platformStatus[item.key]}
                      </p>
                    )}
                  </div>
                </div>
                );
              })}
              <div className="rounded-[1.35rem] border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2">
                <p className="font-extrabold text-slate-950">LinkedIn</p>
                <p className="mt-2 text-slate-600">{user?.name || 'Connected user'}</p>
              </div>
            </div>
          </section>

          <section className="glass-panel rounded-[1.75rem] p-6">
            <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Publishing controls</p>
            <h2 className="mt-1 flex items-center gap-3 text-2xl font-extrabold text-slate-950">
              <Settings2 className="text-teal-700" size={26} />
              Automation mode
            </h2>

            <div className="mt-6 space-y-5">
              <label className="block">
                <span className="text-sm font-bold text-slate-700">Posting Mode</span>
                <select
                  value={form.postingMode || 'ask-first'}
                  onChange={(e) => setForm({ ...form, postingMode: e.target.value })}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 outline-none focus:border-teal-400"
                >
                  <option value="ask-first">Ask before publishing</option>
                  <option value="auto-post">Auto publish on schedule</option>
                </select>
              </label>

              <div className="rounded-[1.35rem] bg-slate-950 p-5 text-white">
                <p className="text-sm font-bold text-teal-200">Schedule</p>
                <p className="mt-2 flex items-center gap-3 text-xl font-extrabold">
                  <CalendarClock size={22} />
                  Every {form.postingIntervalDays || 7} day{Number(form.postingIntervalDays || 7) === 1 ? '' : 's'} at {form.postingTime || '21:00'}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-300">{form.postingTimezone || 'Asia/Kolkata'}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-bold text-slate-700">Repeat every</span>
                  <div className="mt-2 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={form.postingIntervalDays || 7}
                      onChange={(e) => setForm({ ...form, postingIntervalDays: Number(e.target.value) })}
                      className="w-full bg-transparent font-semibold text-slate-700 outline-none"
                    />
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-500"><TimerReset size={15} /> days</span>
                  </div>
                </label>

                <label className="block">
                  <span className="text-sm font-bold text-slate-700">Post time</span>
                  <input
                    type="time"
                    value={form.postingTime || '21:00'}
                    onChange={(e) => setForm({ ...form, postingTime: e.target.value })}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 outline-none focus:border-teal-400"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Timezone</span>
                <select
                  value={form.postingTimezone || 'Asia/Kolkata'}
                  onChange={(e) => setForm({ ...form, postingTimezone: e.target.value })}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 outline-none focus:border-teal-400"
                >
                  {timezoneOptions.map((timezone) => (
                    <option key={timezone} value={timezone}>{timezone}</option>
                  ))}
                </select>
              </label>

              <p className="rounded-2xl border border-teal-300/20 bg-teal-400/10 px-4 py-3 text-sm font-extrabold text-teal-100">{scheduleLabel}</p>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Add more platforms</span>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 outline-none focus:border-teal-400"
                >
                  <option value="">Select platform</option>
                  {additionalPlatforms.map((item) => (
                    <option key={item.key} value={item.key}>{item.label}</option>
                  ))}
                </select>
              </label>

              {platform && (
                <div className="rounded-[1.35rem] border border-slate-200 bg-white p-4">
                  <p className="font-bold text-slate-700">Add {additionalPlatforms.find((item) => item.key === platform)?.label}</p>
                  <input
                    value={form[platform] || ''}
                    onChange={(e) => setForm({ ...form, [platform]: e.target.value })}
                    placeholder="Username or handle"
                    className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium outline-none focus:border-teal-400 focus:bg-white"
                  />
                </div>
              )}

              <button onClick={() => handleUpdate(form)} disabled={savingKey === 'all'} className="shine inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-slate-950 to-teal-700 px-6 py-4 font-extrabold text-white shadow-xl shadow-teal-900/15 hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-70">
                <Save size={19} />
                {savingKey === 'all' ? 'Saving settings...' : 'Save all settings'}
              </button>
              <button
                type="button"
                onClick={() => handleUpdate(form, { goDashboard: true })}
                className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-teal-200 bg-teal-50 px-6 py-4 font-extrabold text-teal-800 hover:-translate-y-1 hover:bg-teal-100"
              >
                Save and refresh dashboard
              </button>
              {message && <p className="rounded-2xl border border-emerald-300/20 bg-emerald-400/15 px-4 py-3 text-sm font-extrabold text-emerald-100">{message}</p>}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Settings;
