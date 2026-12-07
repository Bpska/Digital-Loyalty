export function workforceConfig(category = '') {
  const value = category.toUpperCase();
  const kind = /HOTEL|RESORT|LODGE|STAY/.test(value) ? 'HOTEL' : /SALON|SPA|BEAUTY|PARLOUR/.test(value) ? 'SALON' : 'CAFE';
  const configs = {
    SALON: { label: 'Salon', basePath: '/salon/staff', roles: ['Senior Hair Stylist', 'Hairdresser & Barber', 'Makeup Artist', 'Nail & Lash Artist', 'Spa & Massage Therapist', 'Facial & Skin Care Specialist', 'Receptionist', 'Cashier', 'Salon Manager', 'Salon Assistant'] },
    CAFE: { label: 'Café', basePath: '/restaurant/staff', roles: ['Barista', 'Head Chef', 'Kitchen Chef', 'Kitchen Assistant', 'Waiter / Server', 'Cashier', 'Café Manager', 'Accountant', 'Cleaner'] },
    HOTEL: { label: 'Hotel', basePath: '/hotel/staff', roles: ['Front Desk Receptionist', 'Housekeeper', 'Concierge', 'Hotel Manager', 'Cashier', 'Accountant', 'Maintenance Technician', 'Chef', 'Room Service Attendant', 'Security Staff'] },
  };
  return { kind, ...configs[kind] };
}
