import { useState, useEffect } from 'react';
import api from '../api/axios';

function BookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedQR, setSelectedQR] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data);
    } catch (error) {
      console.error('Failed to fetch bookings', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    
    try {
      await api.post(`/bookings/${id}/cancel`);
      fetchBookings();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to cancel booking');
    }
  };

  if (loading) return <div className="flex justify-center py-32"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div></div>;

  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-8 space-y-12 py-12">
      <h1 className="text-4xl font-extrabold text-white tracking-tight">Your Tickets</h1>
      
      {bookings.length === 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl text-center py-20 px-6">
          <div className="w-20 h-20 bg-neutral-800 rounded-full flex items-center justify-center mx-auto mb-6 text-neutral-500">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
          </div>
          <p className="text-neutral-400 mb-8 text-lg">You don't have any upcoming experiences.</p>
          <a href="/" className="btn-primary inline-flex px-8 py-3 text-lg font-bold">Discover Events</a>
        </div>
      ) : (
        <div className="grid gap-8">
          {bookings.map(booking => (
            <div key={booking.id} className="bg-neutral-900 border border-neutral-800 rounded-[2rem] relative overflow-hidden shadow-2xl flex flex-col md:flex-row">
              {/* Status Indicator */}
              <div className={`absolute top-0 left-0 w-full h-2 md:w-2 md:h-full ${booking.status === 'CONFIRMED' ? 'bg-brand-red' : 'bg-neutral-600'}`}></div>
              
              <div className="flex flex-col md:flex-row w-full p-8 pl-8 md:pl-10">
                <div className="space-y-6 flex-grow">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-3xl font-extrabold text-white mb-2 leading-tight">{booking.event.title}</h2>
                      <p className="text-brand-red font-bold text-lg">{new Date(booking.event.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    <span className={`px-4 py-1.5 rounded-full text-xs font-extrabold tracking-wider ${
                      booking.status === 'CONFIRMED' ? 'bg-brand-red/10 border border-brand-red/20 text-brand-red' : 'bg-neutral-800 border border-neutral-700 text-neutral-400'
                    }`}>
                      {booking.status}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 bg-neutral-950 p-6 rounded-2xl border border-neutral-800/50">
                    <div>
                      <span className="block text-neutral-500 text-xs font-bold uppercase tracking-wider mb-1">Reference</span>
                      <span className="text-white font-mono font-medium">{booking.reference}</span>
                    </div>
                    <div>
                      <span className="block text-neutral-500 text-xs font-bold uppercase tracking-wider mb-1">Total</span>
                      <span className="text-white font-extrabold">${booking.totalAmount}</span>
                    </div>
                    <div className="col-span-2 md:col-span-2">
                      <span className="block text-neutral-500 text-xs font-bold uppercase tracking-wider mb-2">Seats ({booking.seats.length})</span>
                      <div className="flex flex-wrap gap-2">
                        {booking.seats.map(s => (
                          <span key={s.id} className="bg-neutral-800 border border-neutral-700 px-3 py-1 rounded-lg text-white font-medium text-sm">
                            {s.showSeat?.seat?.label || 'N/A'}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex md:flex-col gap-4 justify-center md:border-l border-neutral-800 pt-8 md:pt-0 mt-8 md:mt-0 md:pl-8 shrink-0 min-w-[200px]">
                  {booking.status === 'CONFIRMED' && (
                    <>
                      <button 
                        onClick={() => setSelectedQR(booking.qrCode)}
                        className="btn-primary w-full shadow-brand-red/30 py-4 flex flex-col items-center justify-center gap-2"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm14 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
                        <span>View Pass</span>
                      </button>
                      <button 
                        onClick={() => handleCancel(booking.id)}
                        className="text-neutral-500 font-medium text-sm hover:text-white transition-colors"
                      >
                        Cancel Booking
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedQR && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100] p-4" onClick={() => setSelectedQR(null)}>
          <div className="bg-white p-8 rounded-[2rem] max-w-sm w-full relative shadow-2xl transform transition-transform scale-100" onClick={e => e.stopPropagation()}>
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-white/50 text-sm font-bold tracking-widest uppercase">
              Swipe down to close
            </div>
            <button 
              className="absolute top-4 right-4 bg-neutral-100 text-neutral-500 hover:text-black p-2 rounded-full transition-colors"
              onClick={() => setSelectedQR(null)}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <div className="text-center mb-8 pt-4">
              <h3 className="text-2xl font-extrabold text-black mb-2">Scan at Entry</h3>
              <p className="text-neutral-500 font-medium">Please have your brightness turned up</p>
            </div>
            <div className="bg-white border-2 border-neutral-100 p-4 rounded-3xl shadow-sm mb-6">
              <img src={selectedQR} alt="Ticket QR" className="w-full h-auto mix-blend-multiply" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingHistory;
