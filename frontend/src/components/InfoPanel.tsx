import { useState } from "react";

const InfoPanel = () => {
    const [open, setOpen] = useState(true);

    return (
        <div className="p-4 bg-white/80 rounded-lg shadow-md border border-gray-200/40 z-10 flex flex-col max-w-3xl h-fit">
            <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold">TSP Pothole Reporting and Optimal Pathfinding</h2>
                <div className="h-6 w-6 cursor-pointer" onClick={() => setOpen(!open)}>
                    {open ? (
                        
<svg
  xmlns="http://www.w3.org/2000/svg"
  width="32"
  height="32"
  viewBox="0 0 24 24"
  fill="none"
  stroke="#000000"
  stroke-width="1"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M6 15l6 -6l6 6" />
</svg>
                    ) : (
                        
<svg
  xmlns="http://www.w3.org/2000/svg"
  width="32"
  height="32"
  viewBox="0 0 24 24"
  fill="none"
  stroke="#000000"
  stroke-width="1"
  stroke-linecap="round"
  stroke-linejoin="round"
>
    <path d="M6 9l6 6l6 -6" />
</svg>
                    )}
                    
                </div>
            </div>
            <p className="font-semibold">By Ethan Shan</p>
            <div className={open ? 'h-full' : 'h-0 overflow-hidden'}>
                        <p>This application allows you to report potholes, add service centers, and determine optimal routes for repair. Of course, this application isn't just limited to potholes and service centers, and can be utilized in any application where spatial analysis and optimization are needed.</p>
                        <p>Click on the map to report a pothole or add a center. Hover over a point and press the "delete" key to remove it.</p>
                        <p>Use the functions panel to recalculate the Voronoi diagram or get the optimal path (this takes a while, so please be patient).</p>

            </div>
        </div>
    )
}

export default InfoPanel;