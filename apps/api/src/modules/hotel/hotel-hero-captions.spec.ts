import { publicHotelHeroCaptions } from './hotel-hero-captions';

it('uses saved cover order and excludes captions for removed or unrelated photos', () => {
  expect(publicHotelHeroCaptions(['/uploads/branches/lobby.jpg', '/uploads/branches/front.jpg'], [
    { url: '/uploads/branches/front.jpg', title: ' Front entrance ', subtitle: 'Street view' },
    { url: '/uploads/branches/old.jpg', title: 'Removed photo' },
    { url: '/uploads/branches/lobby.jpg', title: 'Lobby' },
  ])).toEqual([
    { url: '/uploads/branches/lobby.jpg', title: 'Lobby', subtitle: '' },
    { url: '/uploads/branches/front.jpg', title: 'Front entrance', subtitle: 'Street view' },
  ]);
});
