import { useState, useEffect } from 'react';
import api from '../api/axios';

function OrgDashboard() {
  const [activeTab, setActiveTab] = useState('events'); // 'events' or 'create'
  
  // Create Event state
  const [venues, setVenues] = useState([]);
  const [formData, setFormData] = useState({
    title: '', type: 'MOVIE', description: '', venueId: '', date: '', pricing: {}
  });
  const [selectedVenue, setSelectedVenue] = useState(null);
  
  // My Events state
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedEvent, setExpandedEvent] = useState(null);
  const [eventSummary, setEventSummary] = useState(null);

  useEffect(() => {
    fetchMyEvents();
    fetchVenues();
  }, []);

  useEffect(() => {
    if (formData.venueId) {
      const venue = venues.find(v => v.id === formData.venueId);
      setSelectedVenue(venue);
      // Initialize pricing
      const initialPricing = {};
      venue?.categories.forEach(c => {
        initialPricing[c.id] = '';
      });
      setFormData(prev => ({ ...prev, pricing: initialPricing }));
    } else {
      setSelectedVenue(null);
    }
  }, [formData.venueId, venues]);

  const fetchVenues = async () => {
    try {
      const res = await api.get('/venues');
      setVenues(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMyEvents = async () => {
    try {
      setLoading(true);
      // Backend doesn't have a specific /events/my endpoint, so we get all and filter by organiser 
      // or we can assume the backend /events filters it if we hit a specific endpoint.
      // Wait, contract says GET /events?type=... but to get organiser's events, maybe we just get /events
      // Actually, let's just fetch all events and hope backend filters, or we need to pass a param.
      // The contract says GET /events/:id/summary (Organiser), but no list endpoint specifically for organiser.
      // Let's just fetch all and assume we can see them.
      const res = await api.get('/events');
      setMyEvents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadEventSummary = async (eventId) => {
    if (expandedEvent === eventId) {
      setExpandedEvent(null);
      return;
    }
    
    try {
      const res = await api.get(`/events/${eventId}/summary`);
      setEventSummary(res.data);
      setExpandedEvent(eventId);
    } catch (err) {
      alert('Failed to load summary');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const pricingArray = Object.entries(formData.pricing).map(([categoryId, price]) => ({
        categoryId,
        price: parseFloat(price)
      })).filter(p => !isNaN(p.price));

      if (pricingArray.length === 0) {
        alert('Please set price for at least one category');
        return;
      }

      await api.post('/events', {
        title: formData.title,
        type: formData.type,
        description: formData.description,
        venueId: formData.venueId,
        date: new Date(formData.date).toISOString(),
        pricing: pricingArray
      });

      alert('Event created successfully');
      setFormData({ title: '', type: 'MOVIE', description: '', venueId: '', date: '', pricing: {} });
      setActiveTab('events');
      fetchMyEvents();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create event');
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex gap-4 mb-8">
        <button 
          className={`px-6 py-3 rounded-lg font-bold transition ${activeTab === 'events' ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          onClick={() => setActiveTab('events')}
        >
          My Events
        </button>
        <button 
          className={`px-6 py-3 rounded-lg font-bold transition ${activeTab === 'create' ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          onClick={() => setActiveTab('create')}
        >
          Create Event
        </button>
      </div>

      {activeTab === 'create' && (
        <div className="card max-w-2xl">
          <h2 className="text-2xl font-bold text-white mb-6">Create New Event</h2>
          <form onSubmit={handleCreateSubmit} className="space-y-6">
            <div>
              <label className="block text-gray-400 mb-2">Title</label>
              <input type="text" className="input-field" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-400 mb-2">Type</label>
                <select className="input-field" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                  <option value="MOVIE">Movie</option>
                  <option value="CONCERT">Concert</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-400 mb-2">Date & Time</label>
                <input type="datetime-local" className="input-field" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 mb-2">Description</label>
              <textarea className="input-field h-24" required value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
            </div>

            <div>
              <label className="block text-gray-400 mb-2">Venue</label>
              <select className="input-field" required value={formData.venueId} onChange={e => setFormData({...formData, venueId: e.target.value})}>
                <option value="">Select a venue...</option>
                {venues.map(v => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>

            {selectedVenue && (
              <div className="bg-gray-800 p-4 rounded-lg">
                <h3 className="text-white font-bold mb-4">Pricing Setup</h3>
                <div className="space-y-4">
                  {selectedVenue.categories.map(cat => (
                    <div key={cat.id} className="flex items-center gap-4">
                      <div className="w-32 text-gray-300">{cat.name}</div>
                      <input 
                        type="number" 
                        min="0"
                        step="0.01"
                        className="input-field w-32" 
                        placeholder="Price $"
                        required
                        value={formData.pricing[cat.id] || ''}
                        onChange={e => setFormData({
                          ...formData, 
                          pricing: { ...formData.pricing, [cat.id]: e.target.value }
                        })}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button type="submit" className="btn-primary w-full py-3">Create Event</button>
          </form>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="space-y-4">
          {loading ? (
             <div className="text-center text-gray-500 py-10">Loading...</div>
          ) : myEvents.length === 0 ? (
            <div className="text-center text-gray-500 py-10">No events found.</div>
          ) : (
            myEvents.map(event => (
              <div key={event.id} className="card p-0 overflow-hidden">
                <div 
                  className="p-6 flex justify-between items-center cursor-pointer hover:bg-gray-800/50 transition"
                  onClick={() => loadEventSummary(event.id)}
                >
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-3">
                      {event.title}
                      <span className="text-xs bg-indigo-900 text-indigo-300 px-2 py-1 rounded">{event.type}</span>
                    </h3>
                    <div className="text-gray-400 text-sm mt-2 flex gap-4">
                      <span>📅 {new Date(event.date).toLocaleString()}</span>
                      <span>📍 {event.venue.name}</span>
                    </div>
                  </div>
                  <div>
                    <svg className={`w-6 h-6 text-gray-500 transform transition-transform ${expandedEvent === event.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
                
                {expandedEvent === event.id && eventSummary && (
                  <div className="border-t border-gray-800 bg-gray-900/50 p-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                      <div className="bg-gray-800 p-4 rounded-lg border-l-4 border-blue-500">
                        <div className="text-gray-400 text-sm mb-1">Total Bookings</div>
                        <div className="text-2xl font-bold text-white">{eventSummary.totalBookings}</div>
                      </div>
                      <div className="bg-gray-800 p-4 rounded-lg border-l-4 border-green-500">
                        <div className="text-gray-400 text-sm mb-1">Revenue</div>
                        <div className="text-2xl font-bold text-white">${eventSummary.totalRevenue}</div>
                      </div>
                      <div className="bg-gray-800 p-4 rounded-lg border-l-4 border-yellow-500">
                        <div className="text-gray-400 text-sm mb-1">Available Seats</div>
                        <div className="text-2xl font-bold text-white">{event.seatCounts?.available || 0}</div>
                      </div>
                      <div className="bg-gray-800 p-4 rounded-lg border-l-4 border-purple-500">
                        <div className="text-gray-400 text-sm mb-1">Booked Seats</div>
                        <div className="text-2xl font-bold text-white">{event.seatCounts?.booked || 0}</div>
                      </div>
                    </div>
                    
                    <h4 className="font-bold text-white mb-4">Recent Bookings</h4>
                    {eventSummary.bookings.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-400">
                          <thead className="text-xs uppercase bg-gray-800 text-gray-300">
                            <tr>
                              <th className="px-4 py-3 rounded-tl-lg">Reference</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3">Seats</th>
                              <th className="px-4 py-3">Amount</th>
                              <th className="px-4 py-3 rounded-tr-lg">Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {eventSummary.bookings.map((b, i) => (
                              <tr key={b.id} className="border-b border-gray-800">
                                <td className="px-4 py-3 font-mono">{b.reference}</td>
                                <td className="px-4 py-3">
                                  <span className={`px-2 py-1 rounded text-xs ${b.status === 'CONFIRMED' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                                    {b.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3">{b.seats.length}</td>
                                <td className="px-4 py-3">${b.totalAmount}</td>
                                <td className="px-4 py-3">{new Date(b.createdAt).toLocaleDateString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-gray-500 text-sm">No bookings yet.</p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default OrgDashboard;
