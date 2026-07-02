import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, XCircle, AlertCircle, CreditCard,
  Smartphone, RefreshCw, Clock,
} from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../components/ui/Toast';
import { LoadingSpinner } from '../components/ui/Loading';
import LoadingPage from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';

const PROVIDERS = [
  {
    id: 'MTN',
    label: 'MTN Mobile Money',
    color: 'bg-yellow-400',
    textColor: 'text-yellow-900',
    border: 'border-yellow-400',
    activeBg: 'bg-yellow-50',
  },
  {
    id: 'Telecel',
    label: 'Telecel Cash',
    color: 'bg-red-500',
    textColor: 'text-white',
    border: 'border-red-400',
    activeBg: 'bg-red-50',
  },
  {
    id: 'Airtel Tigo',
    label: 'Airtel Tigo Money',
    color: 'bg-red-700',
    textColor: 'text-white',
    border: 'border-red-700',
    activeBg: 'bg-rose-50',
  },
];

function formatGHS(amount) {
  return `GHS ${Number(amount).toFixed(2)}`;
}

export default function QuotePaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const requestId = searchParams.get('requestId');

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [accepting, setAccepting] = useState(false);
  const [declining, setDeclining] = useState(false);

  const [provider, setProvider] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [paying, setPaying] = useState(false);
  const [paymentPending, setPaymentPending] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  function load() {
    setLoading(true);
    setError(null);
    api.get(`/requests/${requestId}`)
      .then(res => setRequest(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { if (requestId) load(); else setLoading(false); }, [requestId]);

  async function handleAccept() {
    setAccepting(true);
    try {
      await api.put(`/requests/${requestId}/quote/accept`, { action: 'accept' });
      addToast('Quote accepted! Proceed to payment.', 'success');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAccepting(false);
    }
  }

  async function handleDecline() {
    setDeclining(true);
    try {
      await api.put(`/requests/${requestId}/quote/accept`, { action: 'decline' });
      addToast('Quote declined. We will notify your technician.', 'info');
      navigate('/requests');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeclining(false);
    }
  }

  async function handlePayment(e) {
    e.preventDefault();
    if (!provider) { addToast('Please select a payment provider', 'error'); return; }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) { setPhoneError('Enter a valid 10-digit number'); return; }
    setPhoneError('');
    setPaying(true);
    try {
      await api.post(`/requests/${requestId}/payment`, { provider, phoneNumber: phone });
      setPaymentPending(true);
      addToast(`Payment request sent to ${provider} number ${phone}. Awaiting confirmation...`, 'info');
      // Poll for payment completion
      const poll = setInterval(async () => {
        try {
          const res = await api.get(`/requests/${requestId}`);
          if (res.data.status === 'completed' || res.data.payment?.status === 'completed') {
            clearInterval(poll);
            setPaymentDone(true);
            setPaymentPending(false);
            addToast('Payment confirmed! Your service is complete.', 'success');
          }
        } catch {}
      }, 2000);
      setTimeout(() => clearInterval(poll), 30000);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setPaying(false);
    }
  }

  if (loading) return <LoadingPage />;

  if (!requestId) {
    return (
      <EmptyState
        icon={CreditCard}
        title="No request selected"
        message="Navigate here from your requests list to view quotes and make payment."
        action={<button className="btn-primary" onClick={() => navigate('/requests')}>View My Requests</button>}
      />
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mb-3" />
        <p className="text-gray-700 font-medium mb-1">Failed to load request</p>
        <p className="text-sm text-gray-500 mb-5">{error}</p>
        <button onClick={load} className="btn-secondary">
          <RefreshCw className="w-4 h-4 mr-2" />Retry
        </button>
      </div>
    );
  }

  if (!request) return null;

  const { quote, payment } = request;

  // Payment confirmed
  if (paymentDone || (payment?.status === 'completed' && ['completed', 'rated'].includes(request.status))) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="card card-body text-center">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-11 h-11 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Confirmed!</h2>
          <p className="text-gray-600 mb-1">
            {formatGHS(payment?.amount || quote?.amount)} paid via <strong>{payment?.provider}</strong>
          </p>
          <p className="text-sm text-gray-500 mb-8">
            Your technician has been notified. Thank you for using EmergencyFix!
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button className="btn-primary flex-1" onClick={() => navigate(`/rate?requestId=${requestId}`)}>
              Rate Technician
            </button>
            <button className="btn-secondary flex-1" onClick={() => navigate('/requests')}>
              My Requests
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pending payment (waiting for provider confirmation)
  if (paymentPending) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="card card-body text-center">
          <div className="w-20 h-20 bg-amber-50 border-2 border-amber-200 rounded-full flex items-center justify-center mx-auto mb-5">
            <Smartphone className="w-10 h-10 text-amber-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Check Your Phone</h2>
          <p className="text-gray-600 mb-2">
            A payment prompt has been sent to <strong>{phone}</strong> via <strong>{provider}</strong>.
          </p>
          <p className="text-sm text-gray-500 mb-8">
            Enter your PIN on your phone to confirm the payment of <strong>{formatGHS(quote?.amount || 0)}</strong>.
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
            <LoadingSpinner size="sm" />
            Waiting for confirmation...
          </div>
        </div>
      </div>
    );
  }

  // No quote yet
  if (!quote) {
    return (
      <div className="max-w-lg mx-auto">
        <button onClick={() => navigate('/requests')} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-5 transition-colors">
          <ArrowLeft className="w-4 h-4" />Back to Requests
        </button>
        <EmptyState
          icon={Clock}
          title="Awaiting quote"
          message="Your technician is assessing the issue and will send a quote shortly."
          action={
            <button onClick={load} className="btn-secondary">
              <RefreshCw className="w-4 h-4 mr-2" />Refresh
            </button>
          }
        />
      </div>
    );
  }

  const breakdown = Array.isArray(quote.breakdown) ? quote.breakdown : [];
  const quoteAccepted = quote.status === 'accepted' || ['accepted', 'in_progress', 'completed'].includes(request.status);

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => navigate('/requests')} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-5 transition-colors">
        <ArrowLeft className="w-4 h-4" />Back to Requests
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {quoteAccepted ? 'Payment' : 'Quote from Technician'}
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Request #{request.id} · {request.category} · {request.techName}
        </p>
      </div>

      {/* Quote breakdown */}
      <div className="card mb-5">
        <div className="card-body pb-4">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Quote Breakdown</h2>
          <div className="space-y-2.5 mb-4">
            {breakdown.map((item, i) => (
              <div key={i} className="flex justify-between items-center text-sm">
                <span className="text-gray-600">{item.item}</span>
                <span className="font-medium text-gray-900">{formatGHS(item.amount)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
            <span className="font-semibold text-gray-900">Total</span>
            <span className="text-xl font-bold text-primary-700">{formatGHS(quote.amount)}</span>
          </div>
        </div>
        {!quoteAccepted && (
          <div className="px-6 pb-5 flex gap-3">
            <button
              onClick={handleAccept}
              disabled={accepting || declining}
              className="btn-primary flex-1"
            >
              {accepting ? <LoadingSpinner size="sm" className="mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
              Accept Quote
            </button>
            <button
              onClick={handleDecline}
              disabled={accepting || declining}
              className="btn-danger flex-1"
            >
              {declining ? <LoadingSpinner size="sm" className="mr-2" /> : <XCircle className="w-4 h-4 mr-2" />}
              Decline
            </button>
          </div>
        )}
        {quoteAccepted && (
          <div className="px-6 pb-4">
            <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 rounded-lg px-3 py-2.5">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              Quote accepted — complete payment below
            </div>
          </div>
        )}
      </div>

      {/* Payment form (shown after accept) */}
      {quoteAccepted && !payment && (
        <div className="card card-body">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Mobile Money Payment</h2>

          <div className="mb-5">
            <p className="text-xs font-medium text-gray-700 mb-3">Select Provider</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PROVIDERS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProvider(p.id)}
                  className={`border-2 rounded-xl p-3 text-left transition-all duration-150 ${
                    provider === p.id
                      ? `${p.activeBg} ${p.border} shadow-sm`
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className={`w-6 h-6 rounded ${p.color} mb-2`} />
                  <p className="text-xs font-semibold text-gray-800">{p.label}</p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handlePayment}>
            <div className="mb-5">
              <label className="text-xs font-medium text-gray-700 mb-1.5 block">
                Mobile Number
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">+233</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => { setPhone(e.target.value); setPhoneError(''); }}
                  placeholder="XX XXX XXXX"
                  className={`input-field pl-14 ${phoneError ? 'border-red-400' : ''}`}
                  maxLength={15}
                />
              </div>
              {phoneError && <p className="mt-1 text-xs text-red-600">{phoneError}</p>}
            </div>

            <div className="bg-gray-50 rounded-xl p-4 mb-5">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Amount to pay</span>
                <span className="font-bold text-gray-900 text-base">{formatGHS(quote.amount)}</span>
              </div>
              {provider && (
                <p className="text-xs text-gray-500">
                  A payment prompt will be sent to your {provider} number. Enter your PIN to confirm.
                </p>
              )}
            </div>

            <button type="submit" disabled={paying} className="btn-primary w-full py-3.5 text-base">
              {paying ? (
                <><LoadingSpinner size="sm" className="mr-2" />Processing...</>
              ) : (
                <><Smartphone className="w-5 h-5 mr-2" />Pay {formatGHS(quote.amount)}</>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
