import { Center } from '../types/types';
import { a } from './helpers';

const AddCenterButton = ({ nearestPoint, onAdded, setState }: { nearestPoint: [number, number], onAdded: () => void, setState: (newCenter: Center) => void }) => {
  const handleAddClick = () => {
    a.post('/addCenter', { coordinates: nearestPoint, name: 'NYC DOT' }).then(response => {
      if (response.status === 200) {
        setState(response.data[0]);
        onAdded();
      }
    }).catch(error => {
      console.error('Error adding center:', error);
      alert('Failed to add center. Please try again later.');
    });
  };

  return (
    <button onClick={() => handleAddClick()} className="text-white bg-green-500 hover:bg-green-700 font-bold py-2 px-4 rounded">
      Add Center
    </button>
  );
};

export default AddCenterButton;
