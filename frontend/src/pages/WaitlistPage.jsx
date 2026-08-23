import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

function WaitlistPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchWaitlist();
    
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchWaitlist = async () => {
    try {
      const res = await api.get('/waitlist/my');
      setEntries(res.data);
    } catch (error) {
      console.error('Failed to fetch waitlist', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id) => {
    try {
      const res = await api.post(`/waitlist/${id}/accept`);
      alert('Offer accepted successfully! Your booking is confirmed.');
      navigate('/bookings');
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to accept offer');
      fetchWaitlist();
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'WAITING': return <span className="bg-blue-900/50 text-blue-400 px-3 py-1 rounded-full text-xs font-bold border border-blue-800">WAITING</span>;
      case 'OFFERED': return <span className="bg-yellow-900/50 text-yellow-400 px-3 py-1 rounded-full text-xs font-bold border border-yellow-800 animate-pulse">ACTION REQUIRED</span>;
      case 'EXPIRED': return <span className="bg-red-900/50 text-red-400 px-3 py-1 rounded-full text-xs font-bold border border-red-800">EXPIRED</span>;
      case 'FULFILLED': return <span className="bg-green-900/50 text-green-400 px-3 py-1 rounded-full text-xs font-bold border border-green-800">FULFILLED</span>;
      default: return null;
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold text-white">My Waitlists</h1>
      
      {entries.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          You are not on any waitlists.
        </div>
      ) : (
        <div className="grid gap-6">
          {entries.map(entry => {
            const isOffered = entry.status === 'OFFERED';
            let timeLeft = 0;
            if (isOffered && entry.offerExpiresAt) {
              timeLeft = Math.max(0, Math.floor((new Date(entry.offerExpiresAt).getTime() - currentTime.getTime()) / 1000));
            }
            
            return (
              <div key={entry.id} className={`card ${isOffered ? 'border-yellow-600 bg-yellow-900/10' : ''}`}>
                <div className="flex flex-col md:flex-row justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-4 mb-2">
                      <h2 className="text-xl font-bold text-white">{entry.event.title}</h2>
                      {getStatusBadge(entry.status)}
                    </div>
                    <div className="text-gray-400 text-sm mb-4">
                      {new Date(entry.event.date).toLocaleString()}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                      <div>
                        <span className="text-gray-500">Category</span>
                        <div className="text-gray-200 font-semibold">{entry.category.name}</div>
                      </div>
                      {entry.status === 'WAITING' && (
                        <div>
                          <span className="text-gray-500">Position in Queue</span>
                          <div className="text-gray-200 font-semibold">{entry.position}</div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {isOffered && timeLeft > 0 && (
                    <div className="bg-gray-900 p-4 rounded-lg border border-yellow-700 flex flex-col justify-center items-center shrink-0 min-w-[200px]">
                      <div className="text-yellow-500 mb-1 flex items-center gap-2 text-sm font-bold">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        Expires in
                      </div>
                      <div className="text-2xl font-mono text-white mb-3">
                        {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                      </div>
                      <button 
                        onClick={() => handleAccept(entry.id)}
                        className="w-full bg-yellow-600 hover:bg-yellow-500 text-white font-bold py-2 px-4 rounded transition"
                      >
                        Accept Offer
                      </button>
                    </div>
                  )}
                  
                  {isOffered && timeLeft === 0 && (
                    <div className="text-red-400 flex items-center justify-center shrink-0 p-4">
                      Offer Expired
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default WaitlistPage;
