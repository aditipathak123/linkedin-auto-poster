import { ChefHat, Code2, FolderGit2, GitPullRequest } from 'lucide-react';

const ActivitySummary = ({ activity }) => {
  const fetchedAt = activity?.meta?.fetchedAt
    ? new Date(activity.meta.fetchedAt).toLocaleString()
    : 'Not fetched yet';
  const errors = activity?.meta?.errors || [];
  const metrics = [
    {
      label: 'GitHub commits',
      value: activity?.github?.commits ?? 0,
      detail: `${activity?.github?.prs ?? 0} pull requests`,
      accent: 'from-slate-950 to-teal-700',
      icon: FolderGit2,
    },
    {
      label: 'GitHub PRs',
      value: activity?.github?.prs ?? 0,
      detail: 'review-ready activity',
      accent: 'from-blue-700 to-cyan-500',
      icon: GitPullRequest,
    },
    {
      label: 'LeetCode solved',
      value: activity?.leetcode?.solved ?? 0,
      detail: activity?.leetcode?.languages?.length
        ? activity.leetcode.languages.join(', ')
        : activity?.leetcode?.username || 'save username',
      accent: 'from-amber-500 to-orange-600',
      icon: Code2,
    },
    {
      label: 'CF rating',
      value: activity?.codeforces?.rating ?? 'N/A',
      detail: `${activity?.codeforces?.problemsSolved ?? 0} solved`,
      accent: 'from-indigo-700 to-blue-500',
      icon: Code2,
    },
    {
      label: 'CodeChef stars',
      value: activity?.codechef?.stars ?? 'N/A',
      detail: `rating ${activity?.codechef?.rating ?? 'N/A'}`,
      accent: 'from-amber-500 to-orange-600',
      icon: ChefHat,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="hover-lift flex flex-col justify-between gap-3 rounded-[1.25rem] border border-white/10 bg-white/70 px-5 py-4 shadow-sm backdrop-blur sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Live coding activity</p>
          <p className="mt-1 text-sm font-bold text-slate-300">Last fetched: {fetchedAt}</p>
        </div>
        <p className="readable-chip rounded-full px-4 py-2 text-sm font-bold">
          {Object.values(activity?.meta?.connected || {}).filter(Boolean).length}/4 connected
        </p>
      </div>

      {errors.length > 0 && (
        <div className="rounded-[1.25rem] border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-800">
          {errors.map((error) => `${error.platform}: ${error.message}`).join(' | ')}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
          <div
            key={metric.label}
            className="glass-panel gradient-border hover-lift group rounded-[1.5rem] p-5"
            style={{ animationDelay: `${index * 80}ms` }}
          >
            <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${metric.accent} text-white shadow-lg transition duration-300 group-hover:scale-110`}>
              <Icon size={24} />
            </div>
            <p className="text-sm font-extrabold text-slate-300">{metric.label}</p>
            <div className="mt-3 flex min-h-[4.5rem] flex-col justify-end gap-3">
              <p className="text-4xl font-extrabold tracking-normal text-slate-950">{metric.value}</p>
              <span className="readable-chip max-w-full truncate rounded-full px-3 py-1 text-xs font-extrabold">{metric.detail}</span>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};

export default ActivitySummary;
