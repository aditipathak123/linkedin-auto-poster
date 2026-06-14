import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Compass, Database, Link2, WandSparkles } from 'lucide-react';
import { getMe, getStyleMemories } from '../services/api';

const ReadinessPanel = ({ activity, pendingCount }) => {
  const [user, setUser] = useState(null);
  const [styleCount, setStyleCount] = useState(0);

  useEffect(() => {
    Promise.all([getMe(), getStyleMemories()])
      .then(([userRes, styleRes]) => {
        setUser(userRes.data);
        setStyleCount(styleRes.data.length);
      })
      .catch(console.error);
  }, []);

  const connectedProfiles = useMemo(() => {
    if (!user) return 0;
    return [
      user.githubUsername,
      user.leetcodeUsername,
      user.codeforcesHandle,
      user.codechefUsername,
    ].filter(Boolean).length;
  }, [user]);

  const activityAvailable = Boolean(
    activity?.github ||
    activity?.leetcode ||
    activity?.codeforces ||
    activity?.codechef
  );

  const items = [
    {
      label: 'Connect coding profiles',
      detail: `${connectedProfiles}/4 core platforms connected`,
      done: connectedProfiles > 0,
      icon: Link2,
      tone: 'from-teal-500 to-emerald-500',
    },
    {
      label: 'Import old post style',
      detail: `${styleCount} style reference${styleCount === 1 ? '' : 's'} saved`,
      done: styleCount > 0,
      icon: Database,
      tone: 'from-violet-500 to-fuchsia-500',
    },
    {
      label: 'Activity data ready',
      detail: activityAvailable ? 'Latest platform data loaded' : 'Add usernames to load activity',
      done: activityAvailable,
      icon: Compass,
      tone: 'from-blue-500 to-cyan-500',
    },
    {
      label: 'Post review queue',
      detail: `${pendingCount} pending draft${pendingCount === 1 ? '' : 's'}`,
      done: pendingCount > 0,
      icon: WandSparkles,
      tone: 'from-amber-500 to-orange-500',
    },
  ];

  return (
    <div className="glass-panel rounded-[1.75rem] p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Launch checklist</p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-950">Project readiness</h2>
          <p className="mt-3 text-slate-600">Real status from your account, activity APIs, and style memory.</p>
        </div>
        <span className="readable-chip rounded-full px-4 py-2 text-sm font-bold">
          {items.filter((item) => item.done).length}/{items.length}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="hover-lift rounded-[1.25rem] border border-slate-200 bg-white/80 p-4">
              <div className="mb-4 flex items-center justify-between">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${item.tone} text-white`}>
                  <Icon size={21} />
                </div>
                {item.done ? <CheckCircle2 className="text-emerald-600" size={22} /> : <Circle className="text-slate-300" size={22} />}
              </div>
              <p className="font-extrabold text-slate-950">{item.label}</p>
              <p className="mt-1 text-sm font-bold text-slate-300">{item.detail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ReadinessPanel;
