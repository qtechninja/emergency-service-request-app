import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Star, ArrowLeft, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../components/ui/Toast';
import { LoadingSpinner } from '../components/ui/Loading';
import LoadingPage from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';

function StarRating({ value, onChange, size = 8 }) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;
  const labels = ['', 'Terrible', 'Poor', 'Average', 'Good', 'Excellent'];

  return (
    <div>
      <div className="flex gap-2 mb-2">
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            className="focus:outline-none transition-transform duration-100 hover:scale-110"
          >
            <Star
              className={`w-${size} h-${size} transition-colors duration-100 ${
                n <= display ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
              }`}
            />
          </button>
        ))}
      </div>
      {display > 0 && (
        <p className="text-sm font-medium text-amber-600">{labels[display]}</p>
      )}
    </div>
  );
}

export default function RateTechnicianPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const requestId = searchParams.get('requestId');

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!requestId) { setLoading(false); return; }
    api.get(`/requests/${requestId}`)
      .then(res => {
        setRequest(res.data);
        if (res.data.rating) setSubmitted(true);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [requestId]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!score) { addToast('Please select a star rating', 'error'); return; }
    setSubmitting(true);
    try {
      await api.post(`/requests/${requestId}/rating`, { score, comment: comment.trim() || undefined });
      setSubmitted(true);
      addToast('Thank you for your feedback!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingPage />;

  if (!requestId) {
    return (
      <EmptyState
        icon={Star}
        title="No request selected"
        message="Navigate here from your completed request to rate your technician."
        action={<button className="btn-primary" onClick={() => navigate('/requests')}>View My Requests</button>}
      />
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mb-3" />
        <p className="text-gray-700 font-medium mb-5">{error}</p>
        <button onClick={() => navigate('/requests')} className="btn-secondary">
          <ArrowLeft className="w-4 h-4 mr-2" />Back to Requests
        </button>
      </div>
    );
  }

  if (!request) return null;

  if (submitted) {
    const rating = request.rating;
    const displayScore = rating?.score || score;
    const displayComment = rating?.comment || comment;

    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="card card-body text-center">
          <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <Star className="w-10 h-10 fill-amber-400 text-amber-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h2>
          <p className="text-gray-600 mb-4">
            Your feedback helps us maintain high service standards.
          </p>

          {/* Rating display */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
            <div className="flex items-center gap-2 mb-1">
              <p className="text-sm font-medium text-gray-700">
                {request.techName}
              </p>
              <span className="text-xs text-gray-400">· {request.techSpecialty}</span>
            </div>
            <div className="flex gap-1 mb-2">
              {[1, 2, 3, 4, 5].map(n => (
                <Star
                  key={n}
                  className={`w-5 h-5 ${n <= displayScore ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`}
                />
              ))}
            </div>
            {displayComment && (
              <p className="text-sm text-gray-600 italic">"{displayComment}"</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button className="btn-primary flex-1" onClick={() => navigate('/')}>
              New Request
            </button>
            <button className="btn-secondary flex-1" onClick={() => navigate('/requests')}>
              My Requests
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canRate = ['completed', 'in_progress'].includes(request.status) || request.quote?.status === 'accepted';

  if (!canRate && !request.rating) {
    return (
      <EmptyState
        icon={Star}
        title="Service not yet complete"
        message="You can rate your technician once the service has been completed and paid."
        action={
          <button className="btn-secondary" onClick={() => navigate('/requests')}>
            <ArrowLeft className="w-4 h-4 mr-2" />Back to Requests
          </button>
        }
      />
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      <button
        onClick={() => navigate('/requests')}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Requests
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Rate Your Technician</h1>
        <p className="text-sm text-gray-500 mt-0.5">Request #{request.id} · {request.category}</p>
      </div>

      {/* Technician info */}
      <div className="card card-body mb-5">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-primary-700 font-bold text-2xl">{request.techName?.[0]}</span>
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-lg">{request.techName}</p>
            <p className="text-sm text-gray-500">{request.techSpecialty}</p>
            {request.techRating && (
              <p className="text-xs text-amber-600 mt-0.5">Current avg: ★ {request.techRating}</p>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card card-body space-y-5">
        <div>
          <label className="text-sm font-semibold text-gray-900 mb-3 block">
            How was the service? <span className="text-red-500">*</span>
          </label>
          <StarRating value={score} onChange={setScore} size={10} />
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-900 mb-2 block">
            Leave a comment <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder="Tell us about your experience — what went well, anything that could be improved..."
            rows={4}
            className="input-field resize-none"
            maxLength={500}
          />
          <p className="text-xs text-gray-400 text-right mt-1">{comment.length}/500</p>
        </div>

        <button
          type="submit"
          disabled={submitting || score === 0}
          className="btn-primary w-full py-3.5 text-base"
        >
          {submitting ? (
            <><LoadingSpinner size="sm" className="mr-2" />Submitting...</>
          ) : (
            <><CheckCircle className="w-5 h-5 mr-2" />Submit Rating</>
          )}
        </button>
      </form>
    </div>
  );
}
