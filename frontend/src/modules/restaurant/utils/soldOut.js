/** Matches the server: an item marked sold out comes back the next day in India time. */
export const isSoldOutToday = (item) => {
  const menu = item?.variants?.[0]?.attributes?.menu || item?.menuDetails;
  return Boolean(menu?.soldOutOn) && menu.soldOutOn === new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};
