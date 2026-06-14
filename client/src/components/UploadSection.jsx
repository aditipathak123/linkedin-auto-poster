import { useState } from 'react';
import { ImagePlus, UploadCloud } from 'lucide-react';
import { uploadFile } from '../services/api';

const UploadSection = () => {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');

  const handleUpload = async () => {
    if (!file) {
      setMessage('Choose a certificate or screenshot first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await uploadFile(formData);
      setMessage(`Uploaded successfully: ${response.data.url}`);
    } catch (error) {
      setMessage('Upload failed. Please try again.');
    }
  };

  return (
    <div className="glass-panel rounded-[1.75rem] p-6">
      <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Media proof</p>
      <h2 className="mt-1 flex items-center gap-3 text-2xl font-extrabold text-slate-950">
        <ImagePlus className="text-teal-700" size={26} />
        Upload certificates or screenshots
      </h2>
      <p className="mt-3 text-slate-600">Attach visual proof that can support your generated post.</p>

      <div className="gradient-border mt-6 rounded-[1.5rem] bg-white/70 p-5">
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
          className="w-full text-sm font-medium text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-slate-950 file:px-5 file:py-3 file:font-bold file:text-white hover:file:bg-slate-800"
        />
        {file && <p className="mt-4 break-all text-sm font-semibold text-slate-700">{file.name}</p>}
      </div>

      <button onClick={handleUpload} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-3 font-bold text-white shadow-lg shadow-blue-900/15 hover:-translate-y-0.5 hover:bg-blue-700">
        <UploadCloud size={18} />
        Upload file
      </button>
      {message && <p className="mt-4 break-words rounded-2xl bg-slate-100 px-4 py-3 text-sm font-medium text-slate-600">{message}</p>}
    </div>
  );
};

export default UploadSection;
