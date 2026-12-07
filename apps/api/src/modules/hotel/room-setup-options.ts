export const roomPhotoCategories = [
  { tag: 'Room Photo', label: 'Room overview', hint: 'Show the complete room and its layout.' },
  { tag: 'Bed', label: 'Bed & sleeping area', hint: 'Bed, bedding and bedside facilities.' },
  { tag: 'Bathroom', label: 'Bathroom', hint: 'Shower, washbasin and bathroom facilities.' },
  { tag: 'Balcony', label: 'Balcony / terrace', hint: 'Private outdoor space, if available.' },
  { tag: 'Living Area', label: 'Living & seating area', hint: 'Sofa, lounge or seating space.' },
  { tag: 'Workspace', label: 'Desk & workspace', hint: 'Desk, chair and work facilities.' },
  { tag: 'View', label: 'View from the room', hint: 'The actual view from this room category.' },
  { tag: 'Kitchenette', label: 'Kitchen / dining', hint: 'Kitchenette, minibar or dining space.' },
  { tag: 'Entrance', label: 'Entrance & other details', hint: 'Entry, storage and other useful details.' },
];

export const roomAmenityGroups = [
  { category: 'Room essentials', items: [['WIFI','Free Wi-Fi'],['AIR_CONDITIONING','Air conditioning'],['FAN','Ceiling fan'],['HEATING','Heating'],['SMART_TV','Smart TV'],['POWER_BACKUP','Power backup'],['TELEPHONE','Telephone']] },
  { category: 'Bathroom', items: [['ATTACHED_BATHROOM','Attached bathroom'],['HOT_WATER','Hot water'],['SHOWER','Shower'],['BATHTUB','Bathtub'],['TOILETRIES','Toiletries'],['TOWELS','Fresh towels'],['HAIR_DRYER','Hair dryer']] },
  { category: 'Comfort & convenience', items: [['WARDROBE','Wardrobe'],['SAFE','In-room safe'],['DESK','Work desk'],['SOFA','Sofa / seating'],['IRON','Iron & ironing board'],['EXTRA_BED','Extra bed available'],['BLACKOUT_CURTAINS','Blackout curtains'],['ROOM_SERVICE','Room service']] },
  { category: 'Food & drinks', items: [['KETTLE','Electric kettle'],['TEA_COFFEE','Tea / coffee maker'],['MINIBAR','Minibar'],['REFRIGERATOR','Refrigerator'],['BOTTLED_WATER','Drinking water'],['KITCHENETTE','Kitchenette']] },
  { category: 'Outdoor & accessibility', items: [['BALCONY','Private balcony'],['TERRACE','Terrace'],['CITY_VIEW','City view'],['GARDEN_VIEW','Garden view'],['SEA_VIEW','Sea view'],['ACCESSIBLE_ROOM','Accessible room'],['LIFT_ACCESS','Lift access']] },
];
export const standardRoomAmenities = roomAmenityGroups.flatMap(group => group.items.map(([code, name]) => ({ code: code!, name: name!, category: group.category })));
