import React from 'react';

function SeatMap({ seats, selectedSeats, onSeatClick, currentUserId, readOnly }) {
  if (!seats || seats.length === 0) return null;

  // Group seats by row
  const rowsMap = {};
  seats.forEach(showSeat => {
    const row = showSeat.seat.row;
    if (!rowsMap[row]) {
      rowsMap[row] = [];
    }
    rowsMap[row].push(showSeat);
  });
  
  // Sort rows (A, B, C...)
  const sortedRows = Object.keys(rowsMap).sort();
  // Sort seats within row
  sortedRows.forEach(row => {
    rowsMap[row].sort((a, b) => a.seat.number - b.seat.number);
  });

  const getSeatStyle = (showSeat) => {
    const isSelected = selectedSeats.some(s => s.id === showSeat.id);
    const baseColor = showSeat.seat.category.color || '#E23744';
    
    if (showSeat.status === 'AVAILABLE') {
      if (isSelected) {
        return { 
          backgroundColor: '#E23744', 
          borderColor: '#E23744',
          boxShadow: '0 0 15px rgba(226, 55, 68, 0.4)' 
        };
      }
      return { 
        backgroundColor: 'transparent', 
        borderColor: baseColor, 
        opacity: 0.8 
      };
    }
    if (showSeat.status === 'HELD') {
      if (showSeat.heldById === currentUserId) {
        return { backgroundColor: '#E23744', borderColor: '#E23744', opacity: 0.5 }; 
      }
      return { backgroundColor: '#404040', borderColor: '#404040', opacity: 0.5 };
    }
    if (showSeat.status === 'BOOKED') {
      return { backgroundColor: '#171717', borderColor: '#171717', opacity: 0.5 };
    }
    return { backgroundColor: '#171717', borderColor: '#171717', opacity: 0.5 };
  };

  const isClickable = (showSeat) => {
    if (readOnly) return false;
    const isSelected = selectedSeats.some(s => s.id === showSeat.id);
    return showSeat.status === 'AVAILABLE' || isSelected;
  };

  // Collect unique categories for legend
  const categories = [];
  const catMap = new Set();
  seats.forEach(s => {
    if (!catMap.has(s.seat.category.id)) {
      catMap.add(s.seat.category.id);
      categories.push(s.seat.category);
    }
  });

  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full max-w-2xl bg-gradient-to-b from-neutral-800 to-transparent h-1 rounded-t-full shadow-[0_-10px_20px_rgba(255,255,255,0.1)] mb-12 relative">
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-center text-neutral-500 font-bold tracking-[0.8em] text-xs">
          STAGE
        </div>
      </div>
      
      <div className="w-full overflow-x-auto pb-6 seat-map-container">
        <div className="flex flex-col items-center gap-3 min-w-max px-4">
          {sortedRows.map(row => (
            <div key={row} className="flex items-center gap-6">
              <div className="w-6 text-center font-bold text-neutral-600 text-sm">{row}</div>
              <div className="flex gap-3">
                {rowsMap[row].map(showSeat => (
                  <button
                    key={showSeat.id}
                    className={`w-9 h-9 rounded-full border-2 transition-all relative group
                      ${isClickable(showSeat) ? 'hover:scale-110 cursor-pointer' : 'cursor-not-allowed'}`}
                    style={getSeatStyle(showSeat)}
                    onClick={() => isClickable(showSeat) && onSeatClick(showSeat)}
                    disabled={!isClickable(showSeat)}
                  >
                    <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 hidden group-hover:block w-max bg-neutral-800 text-xs text-white px-3 py-1.5 rounded-lg z-10 whitespace-nowrap shadow-xl border border-neutral-700">
                      <span className="font-bold">{showSeat.seat.label}</span> &middot; {showSeat.seat.category.name}
                      <br/>
                      <span className="text-neutral-400">Status: {showSeat.status}</span>
                    </div>
                  </button>
                ))}
              </div>
              <div className="w-6 text-center font-bold text-neutral-600 text-sm">{row}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-6 p-4 bg-neutral-900/50 rounded-2xl border border-neutral-800">
        {categories.map(cat => (
          <div key={cat.id} className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border-2" style={{ borderColor: cat.color || '#E23744' }}></div>
            <span className="text-xs font-bold text-neutral-400">{cat.name}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 ml-4">
          <div className="w-4 h-4 rounded-full bg-brand-red border-2 border-brand-red shadow-[0_0_10px_rgba(226,55,68,0.4)]"></div>
          <span className="text-xs font-bold text-neutral-400">Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-neutral-600 border-2 border-neutral-600 opacity-50"></div>
          <span className="text-xs font-bold text-neutral-400">Held</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-neutral-900 border-2 border-neutral-900 opacity-50"></div>
          <span className="text-xs font-bold text-neutral-400">Sold</span>
        </div>
      </div>
    </div>
  );
}

export default SeatMap;
