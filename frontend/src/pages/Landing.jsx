import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

function Landing() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchEvents();
  }, [type, search]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = {};
      if (type !== 'ALL') params.type = type;
      if (search) params.search = search;
      
      const res = await api.get('/events', { params });
      setEvents(res.data);
    } catch (error) {
      console.error('Failed to fetch events', error);
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (eventId) => {
    // Generate a beautiful, consistent placeholder image for each event
    return `https://picsum.photos/seed/${eventId}/800/1000`;
  };

  return (
    <div className="w-full">
      {/* Hero Section */}
      <div className="relative pt-32 pb-16 px-6 lg:px-8 max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-end gap-8 border-b border-neutral-800/50 mb-12">
        <div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter text-white mb-4">
            Out & About.
          </h1>
          <p className="text-neutral-400 text-lg max-w-lg">
            Discover the best movies, concerts, and live experiences happening in your brand.
          </p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto mt-6 md:mt-0">
          <select 
            className="input-field max-w-[140px] bg-neutral-900/80 backdrop-blur-md border-neutral-800"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="ALL">All Events</option>
            <option value="MOVIE">Movies</option>
            <option value="CONCERT">Concerts</option>
          </select>
          <input 
            type="text" 
            placeholder="Search experiences..." 
            className="input-field bg-neutral-900/80 backdrop-blur-md border-neutral-800 w-full md:w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Events Grid */}
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-32">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-32 text-neutral-500">
            No experiences found in your brand.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map(event => (
              <Link 
                to={`/events/${event.id}`} 
                key={event.id} 
                className="group relative h-[500px] rounded-3xl overflow-hidden block shadow-2xl bg-neutral-900 transform transition-transform duration-300 hover:-translate-y-2"
              >
                {/* Background Image */}
                <img 
                  src={getImageUrl(event.id)} 
                  alt={event.title} 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                
                {/* Gradients */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/90"></div>
                
                {/* Badges */}
                <div className="absolute top-6 flex justify-between w-full px-6">
                  <span className="bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-full text-xs font-bold text-white tracking-wider">
                    {event.type}
                  </span>
                  {event._count.available === 0 && (
                    <span className="bg-brand-red px-3 py-1.5 rounded-full text-xs font-bold text-white tracking-wider">
                      SOLD OUT
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="absolute bottom-0 w-full p-6 flex flex-col justify-end">
                  <h2 className="text-3xl font-extrabold text-white mb-2 leading-tight drop-shadow-lg line-clamp-2">
                    {event.title}
                  </h2>
                  
                  <div className="text-neutral-300 text-sm space-y-1.5 font-medium drop-shadow-md">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-brand-red" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                      {event.venue.name}
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                      {new Date(event.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Landing;
