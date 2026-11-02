import React from 'react';
import { useParams } from 'react-router-dom';
import RestaurantPosPage from './RestaurantPosPage';

export default function TableOrderTakingPage() {
  const { id } = useParams();
  return (
    <div>
      <div className="bg-amber-50 p-3 text-amber-900">
        Table order {id || 'Unselected'} requires an open table session and a configured terminal before it can be sent to the kitchen.
      </div>
      <RestaurantPosPage />
    </div>
  );
}
