import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import SeatMap from '../components/SeatMap';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';

function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchEventDetails();
    
    // Setup Socket.IO
    const socketUrl = import.meta.env.VITE_SOCKET_URL || '/';
    const socket = io(socketUrl, { path: '/socket.io' });
    
    socket.emit('join-event', { eventId: id });
    
    socket.on('seats-updated', ({ eventId, seats: updatedSeats }) => {
      if (eventId === id) {
        setSeats(prevSeats => {
          const newSeats = [...prevSeats];
          updatedSeats.forEach(updated => {
            const index = newSeats.findIndex(s => s.id === updated.id);
            if (index !== -1) {
              newSeats[index] = { ...newSeats[index], ...updated };
              
              // If a selected seat is no longer available (and not held by us), remove it
              if (updated.status !== 'AVAILABLE') {
                if (!(updated.status === 'HELD' && updated.heldById === user?.id)) {
                  setSelectedSeats(prev => prev.filter(s => s.id !== updated.id));
                }
              }
            }
          });
          return newSeats;
        });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [id, user]);

  const fetchEventDetails = async () => {
    try {
      setLoading(true);
      const [eventRes, seatsRes] = await Promise.all([
        api.get(`/events/${id}`),
        api.get(`/events/${id}/seats`)
      ]);
      setEvent(eventRes.data);
      setSeats(seatsRes.data);
    } catch (err) {
      setError('Failed to load event details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeatClick = (seat) => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    const isSelected = selectedSeats.some(s => s.id === seat.id);
    if (isSelected) {
      setSelectedSeats(prev => prev.filter(s => s.id !== seat.id));
    } else {
      setSelectedSeats(prev => [...prev, seat]);
    }
    setError('');
  };

  const handleHoldSeats = async () => {
    if (selectedSeats.length === 0) return;
    
    try {
      setProcessing(true);
      setError('');
      const showSeatIds = selectedSeats.map(s => s.id);
      
      const res = await api.post('/bookings/hold', {
        eventId: id,
        showSeatIds
      });
      
      localStorage.setItem(`hold_${id}`, JSON.stringify({
        expiresAt: res.data.holdExpiresAt,
        seatIds: res.data.showSeatIds
      }));
      
      navigate(`/checkout/${id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to hold seats. Some seats might have been taken.');
      // Refresh seats to get latest state
      const seatsRes = await api.get(`/events/${id}/seats`);
      setSeats(seatsRes.data);
      setSelectedSeats([]);
    } finally {
      setProcessing(false);
    }
  };

  const handleJoinWaitlist = async (categoryId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      setProcessing(true);
      await api.post('/waitlist/join', { eventId: id, categoryId });
      navigate('/waitlist');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join waitlist');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div></div>;
  if (error && !event) return <div className="text-red-500 text-center py-20">{error}</div>;
  if (!event) return null;

  const totalPrice = selectedSeats.reduce((sum, seat) => {
    const pricing = event.pricing.find(p => p.categoryId === seat.seat.category.id);
    return sum + (pricing ? pricing.price : 0);
  }, 0);

  // Check if any category is fully booked
  const categoryStats = {};
  seats.forEach(s => {
    const catId = s.seat.category.id;
    if (!categoryStats[catId]) {
      categoryStats[catId] = { id: catId, name: s.seat.category.name, total: 0, available: 0 };
    }
    categoryStats[catId].total++;
    if (s.status === 'AVAILABLE') categoryStats[catId].available++;
  });
  
  const fullyBookedCategories = Object.values(categoryStats).filter(c => c.available === 0);

  const imageUrl = `https://picsum.photos/seed/${event.id}/1920/1080`;

  return (
    <div className="-mt-20">
      {/* Immersive Hero Image */}
      <div className="relative h-[60vh] min-h-[400px] w-full">
        <img src={imageUrl} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/50 to-transparent"></div>
        <div className="absolute bottom-0 left-0 w-full p-6 lg:p-12 max-w-7xl mx-auto">
          <span className="bg-white/10 backdrop-blur-md border border-white/20 px-4 py-1.5 rounded-full text-xs font-bold text-white tracking-wider mb-4 inline-block">
            {event.type}
          </span>
          <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-tight drop-shadow-xl">{event.title}</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 pb-20 -mt-8 relative z-10">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Main Content (Left) */}
          <div className="flex-grow space-y-8">
            
            {/* Details Card */}
            <div className="bg-neutral-900/80 backdrop-blur-xl border border-neutral-800 p-8 rounded-3xl shadow-2xl">
              <div className="flex flex-wrap gap-8 text-neutral-300">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-neutral-800 flex items-center justify-center text-brand-red">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path></svg>
                  </div>
                  <div>
                    <div className="text-white font-bold">{event.venue.name}</div>
                    <div className="text-sm text-neutral-400">{event.venue.address}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-neutral-800 flex items-center justify-center text-brand-red">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                  </div>
                  <div>
                    <div className="text-white font-bold">{new Date(event.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
                    <div className="text-sm text-neutral-400">{new Date(event.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>
              </div>
              
              {event.description && (
                <div className="mt-8 pt-8 border-t border-neutral-800">
                  <h3 className="text-lg font-bold text-white mb-2">About</h3>
                  <p className="text-neutral-400 leading-relaxed">{event.description}</p>
                </div>
              )}
            </div>

            {/* Waitlist Warning */}
            {fullyBookedCategories.length > 0 && user?.role !== 'ADMIN' && user?.role !== 'ORGANISER' && (
              <div className="bg-brand-red/10 border border-brand-red/30 p-8 rounded-3xl">
                <h2 className="text-2xl font-bold text-white mb-2">Waitlist Available</h2>
                <p className="text-brand-red/80 mb-6">Some sections are fully booked. Join the waitlist to be notified if seats open up.</p>
                <div className="flex flex-wrap gap-4">
                  {fullyBookedCategories.map(c => (
                    <button 
                      key={c.id}
                      onClick={() => handleJoinWaitlist(c.id)}
                      disabled={processing}
                      className="bg-brand-red hover:bg-red-600 text-white font-bold px-6 py-3 rounded-full transition-all hover:scale-105 active:scale-95 shadow-lg shadow-brand-red/20"
                    >
                      Waitlist: {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Seat Map */}
            <div className="bg-neutral-900/50 border border-neutral-800 p-8 rounded-3xl overflow-hidden">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-white">Select Seats</h2>
                <div className="flex gap-4">
                  {event.pricing.map(p => (
                    <div key={p.category.id} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.category.color }}></div>
                      <span className="text-sm font-bold text-white">${p.price}</span>
                    </div>
                  ))}
                </div>
              </div>
              <SeatMap 
                seats={seats} 
                selectedSeats={selectedSeats} 
                onSeatClick={handleSeatClick} 
                currentUserId={user?.id}
                readOnly={user?.role === 'ADMIN' || user?.role === 'ORGANISER'}
              />
            </div>
          </div>

          {/* Sticky Checkout Panel (Right) */}
          {user?.role !== 'ADMIN' && user?.role !== 'ORGANISER' && (
            <div className="w-full lg:w-96 shrink-0">
              <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sticky top-28 shadow-2xl">
                <h2 className="text-xl font-bold text-white mb-6">Your Tickets</h2>
                
                {error && <div className="bg-red-900/30 border border-red-500 text-red-200 p-4 rounded-xl mb-6 text-sm">{error}</div>}
                
                {selectedSeats.length === 0 ? (
                  <div className="text-neutral-500 text-center py-12 border-2 border-dashed border-neutral-800 rounded-2xl">
                    Tap seats on the map to select
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 mb-8 max-h-[300px] overflow-y-auto pr-2">
                      {selectedSeats.map(seat => {
                        const price = event.pricing.find(p => p.categoryId === seat.seat.category.id)?.price || 0;
                        return (
                          <div key={seat.id} className="flex justify-between items-center bg-neutral-800/50 p-4 rounded-2xl">
                            <div>
                              <div className="text-white font-extrabold text-lg">{seat.seat.label}</div>
                              <div className="text-xs text-neutral-400 font-medium">{seat.seat.category.name}</div>
                            </div>
                            <div className="text-white font-bold">${price}</div>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="border-t border-neutral-800 pt-6 mb-8">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-neutral-400 font-medium">Tickets</span>
                        <span className="text-white font-bold">{selectedSeats.length}</span>
                      </div>
                      <div className="flex justify-between items-end mt-4">
                        <span className="text-white font-bold text-xl">Total</span>
                        <span className="text-3xl font-extrabold text-white">${totalPrice}</span>
                      </div>
                    </div>
                    
                    <button 
                      className="btn-primary w-full py-4 text-lg"
                      onClick={handleHoldSeats}
                      disabled={processing || selectedSeats.length === 0}
                    >
                      {processing ? 'Processing...' : 'Checkout'}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default EventDetail;
