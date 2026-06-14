import { FileText } from 'lucide-react';

const PostPreview = ({ content }) => {
  return (
    <div className="rounded-[1.35rem] border border-teal-300/20 bg-slate-950/80 p-5 shadow-2xl shadow-black/20">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-teal-200">AI draft</p>
          <h3 className="mt-1 flex items-center gap-2 text-xl font-extrabold text-white"><FileText size={21} /> Post preview</h3>
        </div>
        <span className="rounded-full border border-amber-300/20 bg-amber-400/15 px-3 py-1 text-sm font-extrabold text-amber-100">Pending</span>
      </div>
      <p className="whitespace-pre-wrap text-[15px] font-medium leading-8 text-slate-100">{content}</p>
    </div>
  );
};

export default PostPreview;
