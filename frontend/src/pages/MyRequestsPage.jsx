import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock, MapPin, CreditCard, Star, AlertCircle, RefreshCw, List, CheckCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import LoadingPage from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';

const STATUS_CONFIG = {
  pending:     { label: 'Pending',     cls: 'badge-warning' },
  assigned:    { label: 'Assigned',    cls: 'badge-primary' },
  en_route:    { label: 'En Route',    cls: 'badge-primary' },
  arrived:     { label: 'Arrived',     cls: 'badge-primary' },
  quoted:      { label: 'Quote Ready', cls: 'badge-warning' },
  accepted:    { label: 'Accepted',    cls: 'badge-primary' },
  in_progress: { label: 'In Progress', cls: 'badge-primary' },
  completed:   { label: 'Completed',   cls: 'badge-success' },
  rated:       { label: 'Rated',       cls: 'badge-success' },
  declined:    { label: 'Declined',    cls: 'badge-danger' },
};

function getActions(req) {
  if (['assigned', 'en_route', 'arrived', 'in_progress'].includes(req.status)) {
    return [{ label: 'Track Technician', path: `/track?requestId=${req.id}`, icon: MapPin, primary: true }];
  }
  if (req.status === 'quoted') {
    return [{ label: 'View Quote', path: `/quote?requestId=${req.id}`, icon: CreditCard, primary: true }];
  }
  if (req.status === 'accepted') {
    return [{ label: 'Make Payment', path: `/quote?requestId=${req.id}`, icon: CreditCard, primary: true }];
  }
  if (req.status === 'completed') {
    return [{ label: 'Rate Technician', path: `/rate?requestId=${req.id}`, icon: Star, primary: true }];
  }
  return [];
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr + (dateStr.includes('Z') ? '' : 'Z')).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const CATEGORY_COLORS = {
  Electrical: 'bg-yellow-100 text-yellow-800',
  Plumbing: 'bg-blue-100 text-blue-800',
  HVAC: 'bg-cyan-100 text-cyan-800',
  Locksmith: 'bg-purple-100 text-purple-800',
  'Appliance Repair': 'bg-gray-100 text-gray-700',
  'Gas Leak': 'bg-red-100 text-red-800',
};

export default function MyRequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    api.get('/requests')
      .then(res => setRequests(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingPage />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mb-3" />
        <p className="text-gray-700 font-medium mb-1">Failed to load requests</p>
        <p className="text-sm text-gray-500 mb-5">{error}</p>
        <button onClick={load} className="btn-secondary">
          <RefreshCw className="w-4 h-4 mr-2" />Try Again
        </button>
      </div>
    );
  }

  if (!requests.length) {
    return (
      <EmptyState
        icon={List}
        title="No requests yet"
        message="Submit your first emergency service request and track it in real time."
        action={
          <button className="btn-primary" onClick={() => navigate('/')}>
            Submit a Request
          </button>
        }
      />
    );
  }

  const active = requests.filter(r => !['completed', 'rated', 'declined'].includes(r.status));
  const history = requests.filter(r => ['completed', 'rated', 'declined'].includes(r.status));

  function RequestCard({ req }) {
    const status = STATUS_CONFIG[req.status] || { label: req.status, cls: 'badge-warning' };
    const actions = getActions(req);
    const catColor = CATEGORY_COLORS[req.category] || 'bg-gray-100 text-gray-700';

    return (
      <div className="card hover:shadow-md transition-shadow duration-150">
        <div className="card-body">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2 mb-1.5">
                <span className="text-xs text-gray-400 font-mono">#{req.id}</span>
                <span className={`badge ${status.cls}`}>{status.label}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${catColor}`}>
                  {req.category}
                </span>
              </div>
              <p className="text-sm text-gray-700 line-clamp-2 leading-relaxed">{req.description}</p>
            </div>

            {req.techName && (
              <div className="flex-shrink-0 text-right">
                <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-1">
                  <span className="text-primary-700 font-semibold text-sm">{req.techName[0]}</span>
                </div>
                <p className="text-xs font-medium text-gray-800 max-w-[80px] truncate">{req.techName.split(' ')[0]}</p>
                {req.techRating && (
                  <p className="text-xs text-amber-600">★ {req.techRating}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {timeAgo(req.createdAt)}
            </span>
            {actions.length > 0 && (
              <div className="flex gap-2">
                {actions.map(action => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.path}
                      onClick={() => navigate(action.path)}
                      className={`text-xs px-3 py-1.5 ${action.primary ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <Icon className="w-3.5 h-3.5 mr-1" />
                      {action.label}
                    </button>
                  );
                })}
              </div>
            )}
            {req.status === 'rated' && (
              <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                <CheckCircle className="w-3.5 h-3.5" />Completed & Rated
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Requests</h1>
          <p className="text-sm text-gray-500 mt-0.5">{requests.length} total request{requests.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={load} className="btn-secondary text-xs px-3 py-1.5">
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
        </button>
      </div>

      {active.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Active ({active.length})
          </h2>
          <div className="space-y-3">
            {active.map(req => <RequestCard key={req.id} req={req} />)}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
            History ({history.length})
          </h2>
          <div className="space-y-3">
            {history.map(req => <RequestCard key={req.id} req={req} />)}
          </div>
        </div>
      )}
    </div>
  );
}
