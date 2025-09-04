import { useState } from "react";
import { a } from "./helpers"

const FunctionPanel = ({ setRoutes }) => {
    const [loading, setLoading] = useState(false);

    return (
        <div className={`p-4 bg-white/80 rounded-lg shadow-md border border-gray-200/40 z-10 flex flex-col space-y-2 h-fit ${loading ? 'pointer-events-none opacity-50' : ''}`}>
            <p>Functions</p>
            <button 
                className="p-2 border border-amber-500 hover:bg-amber-100 rounded-lg cursor-pointer" 
                onClick={() => {
                    setLoading(true);
                    a.post('/recalculateVoronoi').then(response => {
                        setLoading(false);
                        if (response.status === 200) {
                            alert('Voronoi diagram recalculated successfully!');
                        }
                    }).catch(error => {
                        setLoading(false);
                        console.error('Error recalculating Voronoi:', error);
                        alert('Failed to recalculate Voronoi. Please try again later.');
                    });
                }}
            >
                Recalculate Voronoi
            </button>
            <button 
                className="p-2 border border-amber-500 hover:bg-amber-100 rounded-lg cursor-pointer" 
                onClick={() => {
                    setLoading(true);
                    a.get('/getOptimal').then(response => {
                        setLoading(false);
                        if (response.status === 200) {
                            setRoutes(response.data);
                        }
                    })
                }}
            >
                Get Optimal Path
            </button>
        </div>
    )
}

export default FunctionPanel;