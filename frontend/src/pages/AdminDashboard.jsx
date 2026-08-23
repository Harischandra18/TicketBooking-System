import { useState, useEffect } from 'react';
import api from '../api/axios';

function AdminDashboard() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    categories: [
      { name: 'VIP', color: '#fbbf24', rows: 'A,B', seatsPerRow: 10 },
      { name: 'Standard', color: '#60a5fa', rows: 'C,D,E,F', seatsPerRow: 12 }
    ]
  });

  useEffect(() => {
    fetchVenues();
  }, []);

  const fetchVenues = async () => {
    try {
      const res = await api.get('/venues');
      setVenues(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCategory = () => {
    setFormData({
      ...formData,
      categories: [...formData.categories, { name: '', color: '#ffffff', rows: '', seatsPerRow: 10 }]
    });
  };

  const handleUpdateCategory = (index, field, value) => {
    const newCats = [...formData.categories];
    newCats[index][field] = value;
    setFormData({ ...formData, categories: newCats });
  };

  const handleRemoveCategory = (index) => {
    const newCats = formData.categories.filter((_, i) => i !== index);
    setFormData({ ...formData, categories: newCats });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Process rows string to array
      const processedCategories = formData.categories.map(c => ({
        ...c,
        rows: c.rows.split(',').map(r => r.trim().toUpperCase()).filter(r => r),
        seatsPerRow: parseInt(c.seatsPerRow)
      }));

      await api.post('/venues', {
        name: formData.name,
        address: formData.address,
        categories: processedCategories
      });
      
      alert('Venue created successfully');
      setFormData({
        name: '', address: '',
        categories: [{ name: 'VIP', color: '#fbbf24', rows: 'A,B', seatsPerRow: 10 }]
      });
      fetchVenues();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create venue');
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white mb-6">Create New Venue</h2>
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-gray-400 mb-2">Venue Name</label>
              <input type="text" className="input-field" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div>
              <label className="block text-gray-400 mb-2">Address</label>
              <input type="text" className="input-field" required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
            </div>

            <div className="border-t border-gray-800 pt-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-white">Seat Categories</h3>
                <button type="button" onClick={handleAddCategory} className="text-sm bg-gray-800 hover:bg-gray-700 text-white px-3 py-1 rounded">
                  + Add Category
                </button>
              </div>
              
              <div className="space-y-4">
                {formData.categories.map((cat, i) => (
                  <div key={i} className="bg-gray-900 border border-gray-700 p-4 rounded-lg relative">
                    {formData.categories.length > 1 && (
                      <button type="button" onClick={() => handleRemoveCategory(i)} className="absolute top-2 right-2 text-red-500 hover:text-red-400">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Name</label>
                        <input type="text" className="input-field py-1 text-sm" required value={cat.name} onChange={e => handleUpdateCategory(i, 'name', e.target.value)} />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Color</label>
                        <div className="flex gap-2">
                          <input type="color" className="h-8 w-12 bg-transparent border-0 rounded cursor-pointer" value={cat.color} onChange={e => handleUpdateCategory(i, 'color', e.target.value)} />
                          <input type="text" className="input-field py-1 text-sm font-mono" value={cat.color} onChange={e => handleUpdateCategory(i, 'color', e.target.value)} />
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Rows (comma separated)</label>
                        <input type="text" className="input-field py-1 text-sm uppercase" placeholder="A,B,C" required value={cat.rows} onChange={e => handleUpdateCategory(i, 'rows', e.target.value)} />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Seats per Row</label>
                        <input type="number" min="1" max="50" className="input-field py-1 text-sm" required value={cat.seatsPerRow} onChange={e => handleUpdateCategory(i, 'seatsPerRow', e.target.value)} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="btn-primary w-full py-3">Create Venue & Layout</button>
          </form>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-white mb-6">Existing Venues</h2>
        {loading ? (
          <div className="text-center text-gray-500 py-10">Loading...</div>
        ) : venues.length === 0 ? (
          <div className="card text-center text-gray-500 py-10">No venues configured yet.</div>
        ) : (
          <div className="space-y-4">
            {venues.map(venue => (
              <div key={venue.id} className="card">
                <h3 className="text-xl font-bold text-white mb-1">{venue.name}</h3>
                <p className="text-gray-400 text-sm mb-4">{venue.address}</p>
                
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-gray-500 mb-2">Categories & Layout:</div>
                  {venue.categories.map(cat => (
                    <div key={cat.id} className="flex items-center justify-between bg-gray-800 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: cat.color }}></div>
                        <span className="text-gray-300 font-medium">{cat.name}</span>
                      </div>
                      <div className="text-sm text-gray-400">
                        <span className="text-white">{cat._count?.seats || 0}</span> seats
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
