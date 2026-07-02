import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap, Droplets, Wind, Key, Wrench, Flame,
  Camera, X, Upload, CheckCircle, ArrowRight, AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../components/ui/Toast';
import { LoadingSpinner } from '../components/ui/Loading';

const CATEGORIES = [
  { id: 'Electrical', label: 'Electrical', icon: Zap, color: 'text-yellow-600', activeBg: 'bg-yellow-50 border-yellow-400' },
  { id: 'Plumbing', label: 'Plumbing', icon: Droplets, color: 'text-blue-600', activeBg: 'bg-blue-50 border-blue-400' },
  { id: 'HVAC', label: 'AC / HVAC', icon: Wind, color: 'text-cyan-600', activeBg: 'bg-cyan-50 border-cyan-400' },
  { id: 'Locksmith', label: 'Locksmith', icon: Key, color: 'text-purple-600', activeBg: 'bg-purple-50 border-purple-400' },
  { id: 'Appliance Repair', label: 'Appliance Repair', icon: Wrench, color: 'text-gray-600', activeBg: 'bg-gray-100 border-gray-400' },
  { id: 'Gas Leak', label: 'Gas Leak', icon: Flame, color: 'text-red-600', activeBg: 'bg-red-50 border-red-400' },
];

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function HomePage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [issuePhotos, setIssuePhotos] = useState([]);
  const [idPhotos, setIdPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  const issueRef = useRef(null);
  const idRef = useRef(null);

  async function handlePhotoSelect(e, type) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const items = await Promise.all(
      files.map(async f => ({
        preview: URL.createObjectURL(f),
        dataUrl: await fileToBase64(f),
        type,
      }))
    );
    if (type === 'issue') setIssuePhotos(p => [...p, ...items].slice(0, 4));
    else setIdPhotos(p => [...p, ...items].slice(0, 2));
    e.target.value = '';
  }

  function removePhoto(type, idx) {
    if (type === 'issue') setIssuePhotos(p => p.filter((_, i) => i !== idx));
    else setIdPhotos(p => p.filter((_, i) => i !== idx));
  }

  function validate() {
    const errs = {};
    if (!category) errs.category = 'Please select a category';
    if (!description.trim() || description.trim().length < 10)
      errs.description = 'Please describe the issue (min 10 characters)';
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await api.post('/requests', { category, description: description.trim() });
      const requestId = res.data.id;

      const allPhotos = [
        ...issuePhotos.map(p => ({ type: 'issue', dataUrl: p.dataUrl })),
        ...idPhotos.map(p => ({ type: 'id_proof', dataUrl: p.dataUrl })),
      ];
      if (allPhotos.length > 0) {
        await api.post(`/requests/${requestId}/photos`, { photos: allPhotos });
      }

      setSubmitted(res.data);
      addToast('Emergency request submitted! Connecting you with a technician.', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to submit request. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setSubmitted(null);
    setCategory('');
    setDescription('');
    setIssuePhotos([]);
    setIdPhotos([]);
    setErrors({});
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="card card-body text-center">
          <div className="w-18 h-18 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5" style={{ width: 72, height: 72 }}>
            <CheckCircle className="w-10 h-10 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Request Submitted!</h2>
          <p className="text-gray-600 mb-1">
            Request <span className="font-semibold text-primary-600">#{submitted.id}</span> is now active.
          </p>
          <p className="text-sm text-gray-500 mb-8">
            {submitted.technicianId
              ? 'A technician has been assigned and is heading your way. You can track them live.'
              : 'We are locating the nearest available technician. You will be notified shortly.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button className="btn-primary flex-1" onClick={() => navigate('/requests')}>
              View My Requests <ArrowRight className="w-4 h-4 ml-1.5" />
            </button>
            <button className="btn-secondary flex-1" onClick={reset}>
              Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-6 h-6 bg-red-600 rounded flex items-center justify-center">
            <AlertTriangle className="w-3.5 h-3.5 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Report an Emergency</h1>
        </div>
        <p className="text-sm text-gray-500 ml-8">
          Get a certified technician dispatched to you within minutes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Category */}
        <div className="card card-body">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">
            What type of emergency? <span className="text-red-500">*</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => { setCategory(cat.id); setErrors(e => ({ ...e, category: undefined })); }}
                  className={`flex flex-col items-center gap-2.5 p-4 rounded-xl border-2 transition-all duration-150 cursor-pointer ${
                    selected
                      ? `${cat.activeBg} shadow-sm`
                      : 'border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50'
                  }`}
                >
                  <Icon className={`w-6 h-6 ${selected ? cat.color : 'text-gray-400'}`} />
                  <span className={`text-xs font-medium text-center leading-tight ${selected ? cat.color : 'text-gray-600'}`}>
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.category && (
            <p className="mt-3 text-xs text-red-600 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />{errors.category}
            </p>
          )}
        </div>

        {/* Description */}
        <div className="card card-body">
          <label className="text-sm font-semibold text-gray-900 mb-3 block">
            Describe the issue <span className="text-red-500">*</span>
          </label>
          <textarea
            value={description}
            onChange={e => { setDescription(e.target.value); setErrors(er => ({ ...er, description: undefined })); }}
            placeholder="Describe your emergency in detail — what happened, how severe it is, any safety risks..."
            rows={4}
            className={`input-field resize-none ${errors.description ? 'border-red-400 focus:ring-red-400' : ''}`}
          />
          <div className="flex justify-between items-center mt-1.5">
            {errors.description ? (
              <p className="text-xs text-red-600 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />{errors.description}
              </p>
            ) : <span />}
            <span className={`text-xs ${description.length < 10 ? 'text-gray-400' : 'text-emerald-600'}`}>
              {description.length} chars
            </span>
          </div>
        </div>

        {/* Photos */}
        <div className="card card-body">
          <h2 className="text-sm font-semibold text-gray-900 mb-1">Upload Photos</h2>
          <p className="text-xs text-gray-500 mb-5">
            Photos help technicians arrive prepared. ID proof verifies your identity for faster dispatch.
          </p>

          {/* Issue photos */}
          <div className="mb-5">
            <p className="text-xs font-medium text-gray-700 mb-2.5">
              Issue Photos <span className="text-gray-400">— up to 4</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {issuePhotos.map((p, i) => (
                <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 group">
                  <img src={p.preview} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto('issue', i)}
                    className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              ))}
              {issuePhotos.length < 4 && (
                <button
                  type="button"
                  onClick={() => issueRef.current?.click()}
                  className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:border-primary-400 hover:text-primary-500 transition-colors"
                >
                  <Camera className="w-5 h-5" />
                  <span className="text-xs font-medium">Add</span>
                </button>
              )}
            </div>
            <input
              ref={issueRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={e => handlePhotoSelect(e, 'issue')}
            />
          </div>

          {/* ID proof */}
          <div>
            <p className="text-xs font-medium text-gray-700 mb-2.5">
              ID Proof <span className="text-gray-400">— up to 2</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {idPhotos.map((p, i) => (
                <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 group">
                  <img src={p.preview} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto('id_proof', i)}
                    className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              ))}
              {idPhotos.length < 2 && (
                <button
                  type="button"
                  onClick={() => idRef.current?.click()}
                  className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:border-primary-400 hover:text-primary-500 transition-colors"
                >
                  <Upload className="w-5 h-5" />
                  <span className="text-xs font-medium">Upload</span>
                </button>
              )}
            </div>
            <input
              ref={idRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={e => handlePhotoSelect(e, 'id_proof')}
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3.5 text-base"
        >
          {submitting ? (
            <>
              <LoadingSpinner size="sm" className="mr-2" />
              Submitting Request...
            </>
          ) : (
            <>
              <AlertTriangle className="w-5 h-5 mr-2" />
              Submit Emergency Request
            </>
          )}
        </button>
      </form>
    </div>
  );
}
