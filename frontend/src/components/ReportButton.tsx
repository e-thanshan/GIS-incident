import { Pothole } from "../types/types";
import { a } from "./helpers";

const ReportButton = (
  { 
    nearestPoint, 
    onReported, 
    setState 
  }: 
  { 
    nearestPoint: [number, number], 
    onReported: () => void, 
    setState: (newPothole: Pothole) => void 
  }
) => {
  const handleReportClick = () => {
    a.post('/report', { coordinates: nearestPoint }).then(response => {
      if (response.status === 200) {
        setState(response.data[0]);
        onReported();
      }
    }).catch(error => {
      console.error('Error reporting pothole:', error);
      alert('Failed to report pothole. Please try again later.');
    });
  };

  return (
    <button onClick={() => handleReportClick()} className="text-white bg-blue-500 hover:bg-blue-700 font-bold py-2 px-4 rounded">
      Report Pothole
    </button>
  );
};

export default ReportButton;