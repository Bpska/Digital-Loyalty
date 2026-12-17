import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import RoomSetupDialog from '/src/modules/hotel/components/RoomSetupDialog.jsx';
import { hotelApi } from '/src/modules/hotel/api/hotelApi.js';
import '/src/index.css';
window.calls = [];
hotelApi.getRoomSetupOptions = async () => ({ photoCategories: [], amenities: [] });
hotelApi.saveCategorySetup = async (_property, payload) => {
 window.calls.push(payload);
 if (window.failSave) throw new Error('Could not save category. Please try again.');
 const category = { ...(payload.details), id: payload.roomTypeId || 'dummy-type', mediaAssets: [], rooms: [] };
 localStorage.setItem('custom-bed-qa-category', JSON.stringify(category));
 return { id: category.id, category };
};
function App() {
 const [category, setCategory] = useState(() => JSON.parse(localStorage.getItem('custom-bed-qa-category') || 'null'));
 const [open, setOpen] = useState(false);
 return <><button onClick={() => setOpen(true)}>{category ? 'Edit category' : 'Add category'}</button><p id="saved-bed">{category?.bedType}</p>
 {open && <RoomSetupDialog propertyId="dummy-hotel" roomTypes={category ? [category] : []} existingRooms={[]} initialRoomTypeId={category?.id} editing={!!category} categoryEditor onClose={() => setOpen(false)} onSaved={result => setCategory(result.category)} />}</>;
}
createRoot(document.getElementById('root')).render(<App />);
