const FeedbackCard = ({ score, message }) => {
  const isPositive = score >= 5;

  return (
    <div className={`mt-4 rounded-[1.35rem] border p-5 shadow-xl shadow-black/10 ${isPositive ? 'border-emerald-300/25 bg-emerald-400/12' : 'border-amber-300/25 bg-amber-400/12'}`}>
      <div className="flex items-center justify-between gap-4">
        <p className={`text-sm font-extrabold uppercase tracking-wider ${isPositive ? 'text-emerald-100' : 'text-amber-100'}`}>
          AI feedback
        </p>
        <span className="rounded-full border border-white/10 bg-slate-950/70 px-3 py-1 text-sm font-extrabold text-white">
          Score {score ?? 'N/A'}
        </span>
      </div>
      <p className="mt-3 text-[15px] font-semibold leading-7 text-slate-100">
        {message || 'No AI feedback returned yet.'}
      </p>
    </div>
  );
};

export default FeedbackCard;
