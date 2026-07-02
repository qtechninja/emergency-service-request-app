import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Phone, MapPin, Clock, AlertCircle, RefreshCw, ArrowLeft, Navigation, Wifi } from 'lucide-react';
import { api } from '../lib/api';
import LoadingPage from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';

function TechMap({ userLat, userLng, techLat, techLng, techName, techSpecialty }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const techMarkerRef = useRef(null);
  const lineRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    import('leaflet').then(module => {
      const L = module.default || module;

      const map = L.map(mapContainerRef.current).setView([userLat, userLng], 14);
      mapRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://openstreetmap.org" target="_blank">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // User marker — blue pulsing dot
      const userIcon = L.divIcon({
        html: `<div style="
          width: 16px; height: 16px;
          background: #2563EB; border: 3px solid white;
          border-radius: 50%; box-shadow: 0 2px 8px rgba(37,99,235,0.5);
        "></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
        className: '',
      });
      L.marker([userLat, userLng], { icon: userIcon })
        .addTo(map)
        .bindPopup('<b>Your Location</b><br>Waiting for technician');

      // Tech marker — red
      const techIcon = L.divIcon({
        html: `<div style="
          width: 22px; height: 22px;
          background: #EF4444; border: 3px solid white;
          border-radius: 50%; box-shadow: 0 2px 10px rgba(239,68,68,0.5);
        "></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        className: '',
      });
      techMarkerRef.current = L.marker([techLat, techLng], { icon: techIcon })
        .addTo(map)
        .bindPopup(`<b>${techName}</b><br>${techSpecialty}`);

      // Dashed route line
      lineRef.current = L.polyline([[userLat, userLng], [techLat, techLng]], {
        color: '#2563EB',
        weight: 3,
        dashArray: '10 7',
        opacity: 0.65,
      }).addTo(map);

      map.fitBounds([[userLat, userLng], [techLat, techLng]], { padding: [40, 40] });
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        techMarkerRef.current = null;
        lineRef.current = null;
      }
    };
  }, []);

  // Update tech marker position
  useEffect(() => {
    if (!mapRef.current || !techMarkerRef.current) return;
    techMarkerRef.current.setLatLng([techLat, techLng]);
    if (lineRef.current) {
      lineRef.current.setLatLngs([[userLat, userLng], [techLat, techLng]]);
    }
  }, [techLat, techLng]);

  return (
    <div className="card overflow-hidden mb-5">
      <div ref={mapContainerRef} style={{ height: 380 }} />
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-blue-500" />
        <span className="text-xs text-gray-500">Your location</span>
        <span className="mx-2 text-gray-300">|</span>
        <div className="w-3 h-3 rounded-full bg-red-500" />
        <span className="text-xs text-gray-500">Technician</span>
      </div>
    </div>
  );
}

export default function TrackTechnicianPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestId = searchParams.get('requestId');

  const [request, setRequest] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pollError, setPollError] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!requestId) { setLoading(false); return; }
    api.get(`/requests/${requestId}`)
      .then(res => setRequest(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [requestId]);

  useEffect(() => {
    if (!request?.technicianId) return;

    function poll() {
      api.get(`/technicians/${request.technicianId}/location`)
        .then(res => { setLocation(res.data); setPollError(false); })
        .catch(() => setPollError(true));
    }

    poll();
    intervalRef.current = setInterval(poll, 5000);
    return () => clearInterval(intervalRef.current);
  }, [request?.technicianId]);

  if (loading) return <LoadingPage />;

  if (!requestId) {
    return (
      <EmptyState
        icon={MapPin}
        title="No request selected"
        message="Navigate here from your requests list to track your assigned technician in real time."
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
        <button onClick={() => navigate('/requests')} className="btn-secondary">
          <ArrowLeft className="w-4 h-4 mr-2" />Back to Requests
        </button>
      </div>
    );
  }

  if (!request?.technicianId) {
    return (
      <EmptyState
        icon={Navigation}
        title="No technician assigned yet"
        message="We're finding the best available technician for your request. Please check back shortly."
        action={
          <button className="btn-secondary" onClick={() => navigate('/requests')}>
            <ArrowLeft className="w-4 h-4 mr-2" />Back to Requests
          </button>
        }
      />
    );
  }

  const techLat = location?.lat ?? (request.techLat || request.userLat + 0.02);
  const techLng = location?.lng ?? (request.techLng || request.userLng + 0.02);

  return (
    <div>
      <button
        onClick={() => navigate('/requests')}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Requests
      </button>

      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Track Technician</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Request #{request.id} · {request.category}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-full">
          <Wifi className="w-3.5 h-3.5" />
          Live
        </div>
      </div>

      {/* Map */}
      <TechMap
        userLat={request.userLat || 5.6037}
        userLng={request.userLng || -0.1870}
        techLat={techLat}
        techLng={techLng}
        techName={request.techName}
        techSpecialty={request.techSpecialty}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Technician card */}
        <div className="card card-body">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Assigned Technician</h3>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-primary-700 font-bold text-xl">{request.techName?.[0]}</span>
            </div>
            <div>
              <p className="font-semibold text-gray-900">{request.techName}</p>
              <p className="text-sm text-gray-500">{request.techSpecialty}</p>
              {request.techRating && (
                <p className="text-xs text-amber-600 mt-0.5">★ {request.techRating} rating</p>
              )}
            </div>
          </div>
          {request.techPhone && (
            <a
              href={`tel:${request.techPhone}`}
              className="btn-secondary w-full text-sm"
            >
              <Phone className="w-4 h-4 mr-2" />
              {request.techPhone}
            </a>
          )}
        </div>

        {/* ETA card */}
        <div className="card card-body">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Arrival Status</h3>
          {pollError && (
            <div className="flex items-center gap-2 text-xs text-amber-600 mb-3">
              <AlertCircle className="w-3.5 h-3.5" />
              Connection issue — retrying...
            </div>
          )}
          {location ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-3 h-3 rounded-full flex-shrink-0 ${location.arrived ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'}`} />
                <span className="text-sm font-semibold text-gray-900">
                  {location.arrived ? 'Technician has arrived!' : 'On the way to you'}
                </span>
              </div>
              {!location.arrived && (
                <>
                  <div className="flex justify-between text-sm pt-1 border-t border-gray-100">
                    <span className="text-gray-500">Distance</span>
                    <span className="font-medium text-gray-900">
                      {location.distanceMeters > 1000
                        ? `${(location.distanceMeters / 1000).toFixed(1)} km`
                        : `${location.distanceMeters} m`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">ETA</span>
                    <span className="font-medium text-gray-900 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-primary-500" />
                      ~{location.etaMinutes} min
                    </span>
                  </div>
                </>
              )}
              <p className="text-xs text-gray-400 pt-1">
                Updated every 5 seconds
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Fetching live location...
            </div>
          )}
        </div>
      </div>

      {/* Request summary */}
      <div className="card card-body mt-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Request Summary</h3>
        <p className="text-sm text-gray-700 leading-relaxed">{request.description}</p>
      </div>
    </div>
  );
}
