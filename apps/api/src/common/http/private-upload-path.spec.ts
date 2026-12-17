import { isPrivateHotelUploadPath } from './private-upload-path';

describe('private hotel upload static-path protection', () => {
  it.each(['hotel/photo.jpg', 'Hotel/photo.jpg', './hotel/photo.jpg', './/hotel/photo.jpg', 'hotel\\photo.jpg', '.\\hotel\\photo.jpg', '/hotel/photo.jpg', 'hotel//photo.jpg'])('keeps decoded path %s out of public static serving', path => {
    expect(isPrivateHotelUploadPath(path)).toBe(true);
  });
  it.each(['branches/photo.jpg', 'vibes/photo.png', 'hotel-logo/photo.jpg'])('preserves public upload folder %s', path => {
    expect(isPrivateHotelUploadPath(path)).toBe(false);
  });
});
