import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

function Checkout() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  
  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState([]);
  const [holdData, setHoldData] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);
  const [paymentDetails, setPaymentDetails] = useState({ name: '', cardNumber: '', expiry: '', cvc: '' });

  useEffect(() => {
    const data = localStorage.getItem(`hold_${eventId}`);
    if (!data) {
      navigate(`/events/${eventId}`);
      return;
    }
    
    try {
      const parsed = JSON.parse(data);
      setHoldData(parsed);
      fetchDetails(parsed.seatIds);
    } catch (err) {
      navigate(`/events/${eventId}`);
    }
  }, [eventId, navigate]);

  useEffect(() => {
    if (!holdData) return;
    
    const calculateTimeLeft = () => {
      const diff = new Date(holdData.expiresAt).getTime() - new Date().getTime();
      return Math.max(0, Math.floor(diff / 1000));
    };
    
    setTimeLeft(calculateTimeLeft());
    
    const interval = setInterval(() => {
      const remaining = calculateTimeLeft();
      setTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        setError('Your seat hold has expired. Please select seats again.');
        localStorage.removeItem(`hold_${eventId}`);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [holdData, eventId]);

  const fetchDetails = async (seatIds) => {
    try {
      setLoading(true);
      const [eventRes, seatsRes] = await Promise.all([
        api.get(`/events/${eventId}`),
        api.get(`/events/${eventId}/seats`)
      ]);
      
      setEvent(eventRes.data);
      
      // Filter only held seats
      const heldSeats = seatsRes.data.filter(s => seatIds.includes(s.id));
      setSeats(heldSeats);
      
    } catch (err) {
      setError('Failed to load checkout details.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!paymentDetails.name || !paymentDetails.cardNumber || !paymentDetails.expiry || !paymentDetails.cvc) {
        setError('Please fill in all payment details');
        return;
    }
    try {
      setProcessing(true);
      setError('');
      const res = await api.post('/bookings/confirm', { eventId });
      setBooking(res.data);
      localStorage.removeItem(`hold_${eventId}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Booking failed.');
    } finally {
      setProcessing(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const totalPrice = seats.reduce((sum, seat) => {
    const pricing = event?.pricing.find(p => p.categoryId === seat.seat.category.id);
    return sum + (pricing ? pricing.price : 0);
  }, 0);

  if (loading) return <div className="flex justify-center py-32"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div></div>;

  if (booking) {
    return (
      <div className="max-w-md mx-auto pt-20 px-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-[2.5rem] p-10 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-brand-red"></div>
          <div className="w-20 h-20 bg-brand-red/10 border border-brand-red/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-brand-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h2 className="text-3xl font-extrabold text-white mb-2 tracking-tight">Confirmed</h2>
          <p className="text-neutral-400 mb-8 font-medium">Your tickets have been sent to your email.</p>
          
          <div className="bg-white p-6 rounded-3xl mb-8 shadow-inner">
            <img src={booking.qrCode} alt="Ticket QR Code" className="w-full h-auto mix-blend-multiply" />
          </div>
          
          <p className="text-neutral-500 font-mono text-sm mb-8 bg-neutral-950 p-4 rounded-xl border border-neutral-800">
            Ref: <span className="text-white font-bold ml-2">{booking.reference}</span>
          </p>
          
          <Link to="/bookings" className="btn-primary w-full shadow-brand-red/30 py-4 font-bold text-lg">
            View in Wallet
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pt-12 px-6 lg:px-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <h1 className="text-4xl font-extrabold text-white tracking-tight">Checkout</h1>
        {timeLeft > 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 px-6 py-3 rounded-full flex items-center gap-3">
            <svg className="w-5 h-5 text-brand-red animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span className="text-brand-red font-bold font-mono text-lg">{formatTime(timeLeft)}</span>
          </div>
        ) : (
          <div className="bg-red-900/20 text-red-500 px-6 py-3 rounded-full font-bold">
            Hold Expired
          </div>
        )}
      </div>

      {error && timeLeft <= 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl text-center py-20 px-6 shadow-2xl">
          <div className="w-20 h-20 bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-4 tracking-tight">Hold Expired</h2>
          <p className="text-neutral-400 mb-8 max-w-sm mx-auto">{error}</p>
          <button onClick={() => navigate(`/events/${eventId}`)} className="btn-primary px-8 py-3 mx-auto">Return to Event</button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-10">
          <div className="bg-neutral-900 border border-neutral-800 rounded-[2rem] p-8 shadow-2xl">
            <h2 className="text-2xl font-extrabold text-white mb-6">Payment</h2>
            {error && <div className="bg-red-900/20 border border-red-500/50 text-red-200 p-4 rounded-xl mb-6 text-sm">{error}</div>}
            
            <div className="space-y-6">
              <div>
                <label className="block text-neutral-500 text-xs font-bold mb-2 uppercase tracking-wider">Cardholder Name</label>
                <input type="text" className="input-field" placeholder="John Doe" value={paymentDetails.name} onChange={e => setPaymentDetails({...paymentDetails, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-neutral-500 text-xs font-bold mb-2 uppercase tracking-wider">Card Number</label>
                <input type="text" className="input-field font-mono" placeholder="4242 4242 4242 4242" maxLength="19" value={paymentDetails.cardNumber} onChange={e => setPaymentDetails({...paymentDetails, cardNumber: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-neutral-500 text-xs font-bold mb-2 uppercase tracking-wider">Expiry</label>
                  <input type="text" className="input-field font-mono" placeholder="MM/YY" maxLength="5" value={paymentDetails.expiry} onChange={e => setPaymentDetails({...paymentDetails, expiry: e.target.value})} />
                </div>
                <div>
                  <label className="block text-neutral-500 text-xs font-bold mb-2 uppercase tracking-wider">CVC</label>
                  <input type="text" className="input-field font-mono" placeholder="123" maxLength="4" value={paymentDetails.cvc} onChange={e => setPaymentDetails({...paymentDetails, cvc: e.target.value})} />
                </div>
              </div>
              
              <button 
                className="btn-primary w-full mt-8 py-4 text-lg shadow-brand-red/30"
                onClick={handleConfirm}
                disabled={processing || timeLeft <= 0}
              >
                {processing ? 'Processing Securely...' : `Pay $${totalPrice}`}
              </button>
            </div>
          </div>

          <div>
            <div className="bg-neutral-900 border border-neutral-800 rounded-[2rem] p-8 sticky top-28 shadow-xl">
              <h2 className="text-2xl font-extrabold text-white mb-6">Summary</h2>
              <div className="space-y-4 mb-8 max-h-[300px] overflow-y-auto pr-2">
                {seats.map(seat => {
                  const price = event.pricing.find(p => p.categoryId === seat.seat.category.id)?.price || 0;
                  return (
                    <div key={seat.id} className="flex justify-between items-center bg-neutral-950 p-5 rounded-2xl border border-neutral-800/50">
                      <div>
                        <div className="text-white font-extrabold text-lg">{seat.seat.label}</div>
                        <div className="text-xs text-neutral-400 font-bold tracking-wider uppercase mt-1">{seat.seat.category.name}</div>
                      </div>
                      <div className="text-white font-bold text-lg">${price}</div>
                    </div>
                  );
                })}
              </div>
              
              <div className="border-t border-neutral-800 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-neutral-400 font-medium">Subtotal ({seats.length} seats)</span>
                  <span className="text-white font-bold">${totalPrice}</span>
                </div>
                <div className="flex justify-between items-center mb-6">
                  <span className="text-neutral-400 font-medium">Fees</span>
                  <span className="text-white font-bold">$0.00</span>
                </div>
                <div className="flex justify-between items-end border-t border-neutral-800 pt-6">
                  <span className="text-white font-extrabold text-xl">Total</span>
                  <span className="text-4xl font-extrabold text-brand-red">${totalPrice}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Checkout;
