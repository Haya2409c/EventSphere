import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Booth status in the DB → label shown to people
const STATUS_LABEL = { available: 'Available', pending: 'Reserved', booked: 'Booked' };

// booths: real booths of one expo (from GET /booths/expo/:expoId)
// onSelect (optional): called when someone opens a booth (used for +1 view)
// renderAction (optional): custom button for the selected booth (exhibitor page)
const BoothFloorPlan = ({ booths = [], hallName = 'Exhibition Hall', onSelect, renderAction }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [selectedId, setSelectedId] = useState(null);

  // A link like /?booth=A1 pre-selects that booth
  const queryBooth = new URLSearchParams(location.search).get('booth');
  const selectedBooth =
    booths.find((b) => b._id === selectedId) ||
    booths.find((b) => b.boothNumber === queryBooth) ||
    booths[0];

  useEffect(() => {
    if (queryBooth) {
      document.getElementById('floor-plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [queryBooth]);

  const label = (booth) => STATUS_LABEL[booth.status] || booth.status;

  return (
    <section id="floor-plan" className="scroll-mt-24 py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="text-center mb-14">
        <h2 className="text-4xl font-bold text-[#171B36] mb-3">
          Interactive <span className="text-[#5145CD]">Floor Plan</span>
        </h2>
        <p className="text-[#475569] text-lg max-w-2xl mx-auto">
          Click on any booth to check availability, size, and exhibitor details.
        </p>
      </div>

      {booths.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#d8d8d1] bg-white px-6 py-16 text-center text-sm text-[#737980]">
          No booths have been added to this floor plan yet.
        </p>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

        {/* Left: Interactive Booth Grid */}
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-[#E2E8F0] shadow-sm">
          <div className="mb-6 flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-bold text-[#171B36]">{hallName}</span>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#5145CD]"></span> Available</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#F5A623]"></span> Reserved</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#94A3B8]"></span> Booked</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
            {booths.map((booth) => {
              const isSelected = selectedBooth._id === booth._id;
              const statusStyle =
                booth.status === 'available'
                  ? 'border-[#5145CD] bg-[#5145CD]/5 text-[#5145CD] hover:bg-[#5145CD] hover:text-white'
                  : booth.status === 'pending'
                  ? 'border-[#F5A623] bg-[#F5A623]/10 text-[#B45309]'
                  : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B]';

              return (
                <button
                  key={booth._id}
                  type="button"
                  onClick={() => {
                    setSelectedId(booth._id);
                    onSelect?.(booth);
                  }}
                  aria-pressed={isSelected}
                  className={`p-6 rounded-xl border-2 transition-all duration-200 flex flex-col items-center justify-center cursor-pointer ${statusStyle} ${
                    isSelected ? 'ring-4 ring-[#7C3AED]/30 scale-105 shadow-md' : ''
                  }`}
                >
                  <span className="text-2xl font-extrabold">{booth.boothNumber}</span>
                  <span className="text-xs mt-1 font-medium opacity-80">{booth.floorSection}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Booth Details Card */}
        <div className="bg-white p-8 rounded-2xl border border-[#E2E8F0] shadow-md">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold text-[#171B36]">Booth {selectedBooth.boothNumber}</h3>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
              selectedBooth.status === 'available' ? 'bg-[#15803D]/15 text-[#15803D]' :
              selectedBooth.status === 'pending' ? 'bg-[#F5A623]/20 text-[#B45309]' :
              'bg-[#E2E8F0] text-[#475569]'
            }`}>
              {label(selectedBooth)}
            </span>
          </div>

          <div className="space-y-4 text-sm text-[#475569] mb-8">
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <span>Zone</span>
              <span className="font-semibold text-[#171B36]">{selectedBooth.floorSection}</span>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <span>Size</span>
              <span className="font-semibold text-[#171B36]">{selectedBooth.size}</span>
            </div>
            {selectedBooth.status === 'booked' && selectedBooth.exhibitor && (
              <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                <span>Exhibitor</span>
                <span className="font-semibold text-[#171B36]">
                  {selectedBooth.exhibitor.companyName || selectedBooth.exhibitor.name}
                </span>
              </div>
            )}
            {selectedBooth.status === 'booked' && selectedBooth.productsShowcase && (
              <div className="flex justify-between gap-4 border-b border-[#E2E8F0] pb-2">
                <span>Products</span>
                <span className="text-right font-semibold text-[#171B36]">{selectedBooth.productsShowcase}</span>
              </div>
            )}
          </div>

          {renderAction ? (
            renderAction(selectedBooth)
          ) : selectedBooth.status !== 'available' ? (
            <button
              type="button"
              disabled
              className="w-full bg-[#E2E8F0] text-[#64748B] font-semibold py-3 rounded-lg cursor-not-allowed"
            >
              Not Available
            </button>
          ) : !user ? (
            <Link
              to="/register"
              className="block w-full text-center bg-[#5145CD] hover:bg-[#7C3AED] text-white font-semibold py-3 rounded-lg transition-all shadow-md"
            >
              Sign up to book Booth {selectedBooth.boothNumber}
            </Link>
          ) : user.role === 'exhibitor' ? (
            <Link
              to="/exhibitor/booths"
              className="block w-full text-center bg-[#5145CD] hover:bg-[#7C3AED] text-white font-semibold py-3 rounded-lg transition-all shadow-md"
            >
              Book Booth {selectedBooth.boothNumber}
            </Link>
          ) : (
            <p className="text-center text-sm text-[#475569]">This booth is open for exhibitors.</p>
          )}
        </div>

      </div>
      )}
    </section>
  );
};

export default BoothFloorPlan;
