import { useRef, useEffect, useState, use } from 'react';
import { createRoot } from 'react-dom/client';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as turf from '@turf/turf';
import type { FeatureCollection, LineString, Point } from 'geojson';
import { a } from './helpers';
import ReportButton from './ReportButton';
import AddCenterButton from './AddCenterButton';
import FunctionPanel from './FunctionPanel';
import { Center, Pothole } from '../types/types';
import InfoPanel from './InfoPanel';

const Map = () => {
  const mapContainerRef = useRef(null);
  const indexed = turf.geojsonRbush();
  const [potholes, setPotholes] = useState<Pothole[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [routes, setRoutes] = useState([]);
  let map = useRef<maplibregl.Map | null>(null);
  let hoveredCenterId = useRef<number | null>(null);
  let hoveredPotholeId = useRef<number | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    map.current = new maplibregl.Map({
      container: mapContainerRef.current,
      style: 'https://api.maptiler.com/maps/dataviz/style.json?key=tFdKsjNARwfAuDin6Oa0',
      center: [-73.982, 40.768],
      zoom: 10,
    });

    map.current.on('click', (e) => {
        const coordinates = e.lngLat;

        const features = indexed.search(turf.point([coordinates.lng, coordinates.lat])).features as any;
        if (features.length > 0) {
          const candidates = features.map((feature) => {
            const line = turf.lineString(feature.geometry.coordinates);
            const nearest = turf.nearestPointOnLine(line, [coordinates.lng, coordinates.lat], { units: 'meters' });
            feature.properties.dist = nearest.properties.dist;
            feature.nearest = nearest.geometry.coordinates;
            return feature;
          });

          const nearestPoint = candidates.reduce((prev, curr) => (prev.properties.dist < curr.properties.dist ? prev : curr));

          const popupContainer = document.createElement('div');

          const actionGroup = map.current && new maplibregl.Popup()
            .setLngLat([nearestPoint.nearest[0], nearestPoint.nearest[1]])
            .setDOMContent(popupContainer)
            .addTo(map.current);

          createRoot(popupContainer).render(
            <div className='flex flex-col space-y-2 p-2'>
              <ReportButton 
                nearestPoint={nearestPoint.nearest}
                setState={(newPothole) => setPotholes(prev => [...(prev || []), newPothole])}
                onReported={() => actionGroup?.remove()}
              />
              <AddCenterButton 
                nearestPoint={nearestPoint.nearest} 
                setState={(newCenter) => setCenters(prev => [...(prev || []), newCenter])}
                onAdded={() => actionGroup?.remove()} 
              />
            </div>
        
          );

        } else {
          map.current && new maplibregl.Popup()
            .setLngLat(coordinates)
            .setHTML('<h3>Click closer to a line</h3>')
            .addTo(map.current);
        }

    });

    // Fetch data from the backend
    map.current.once('load', async () => {
      try {
        a.get('/centers').then(response => {
          if (response.status === 200) {
            setCenters(response.data);

            map.current?.addSource('centers', {
              type: 'geojson',
              data: {
                type: 'FeatureCollection',
                features: []
              }
            });

            map.current?.addLayer({
              id: 'centers',
              type: 'circle',
              source: 'centers',
              paint: {
                'circle-radius': 6,
                'circle-color': '#0f0',
              },
            });
          }

          return a.get('/potholes')
        }).then(response => {
          if (response.status === 200) {
            setPotholes(response.data);

            map.current?.addSource('potholes', {
              type: 'geojson',
              data: {
                type: 'FeatureCollection',
                features: []
              }
            });

            map.current?.addLayer({
              id: 'potholes',
              type: 'circle',
              source: 'potholes',
              paint: {
                'circle-radius': 6,
                'circle-color': '#f00',
              },
            }, 'centers');
          }

          return a.get('/simple')
        }).then(response => {
          //define the feature collection
          const featureCollection = {
            type: 'FeatureCollection',
            features: response.data.map((item) => ({
              type: 'Feature',
              properties: {
                osm_id: item.osm_id,
                name: item.name,
                highway: item.highway,
              },
              geometry: JSON.parse(item.geom),
            })),
          } as FeatureCollection<LineString>;

          //add line source and layer
          map.current?.addSource('osm-lines', {
            type: 'geojson',
            data: featureCollection
          });

          map.current?.addLayer({
            id: 'osm-lines',
            type: 'line',
            source: 'osm-lines',
            layout: {
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#aaa',
              'line-width': 2,
              'line-opacity': 0.5,
            },
          }, 'potholes')

          //index features
          indexed.load(featureCollection);
        })
        .catch(error => {
          console.error('Error fetching data:', error);
        });

        map.current?.addSource('routes', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: []
          }
        });

        map.current?.addLayer({
          id: 'routes',
          type: 'line',
          source: 'routes',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#ff00ff',
            'line-width': 4,
            'line-opacity': 0.8,
          },
        });
      } catch (error) {
        console.error('Error loading map:', error);
      }
    });

    //handle hover events for delete
    map.current.on('mouseenter', 'centers', (e) => {
      if (e.features && e.features.length > 0) {
        hoveredCenterId.current = e.features[0].properties.id;
        if (map.current) {
          map.current.getCanvas().style.cursor = 'pointer';
        }
      }
    });

    map.current.on('mouseenter', 'potholes', (e) => {
      if (e.features && e.features.length > 0) {
        hoveredPotholeId.current = e.features[0].properties.id;
        if (map.current) {
          map.current.getCanvas().style.cursor = 'pointer';
        }
      }
    });

    map.current.on('mouseleave', 'centers', () => {
      hoveredCenterId.current = null;
      if (map.current) {
        map.current.getCanvas().style.cursor = '';
      }
    });

    map.current.on('mouseleave', 'potholes', () => {
      hoveredPotholeId.current = null;
      if (map.current) {
        map.current.getCanvas().style.cursor = '';
      }
    });

    return () => {
      map.current?.remove();
    };
  }, []);

  // Handle delete key for potholes and centers
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' && hoveredCenterId.current !== null) {
        let temp = hoveredCenterId.current;
        a.delete(`/center/${hoveredCenterId.current}`)
          .then(response => {
            if (response.status === 200) {
              setCenters(prev => prev.filter(center => center.id !== temp));
            }
          })
          .catch(error => {
            console.error('Error deleting center:', error);
            alert('Failed to delete center. Please try again later.');
          });
        hoveredCenterId.current = null;
      } else if (e.key === 'Delete' && hoveredPotholeId.current !== null) {
        let temp = hoveredPotholeId.current;
        a.delete(`/pothole/${hoveredPotholeId.current}`)
          .then(response => {
            if (response.status === 200) {
              setPotholes(prev => prev.filter(pothole => pothole.id !== temp));
            }
          })
          .catch(error => {
            console.error('Error deleting pothole:', error);
            alert('Failed to delete pothole. Please try again later.');
          });
        hoveredPotholeId.current = null;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // update routes on change
  useEffect(() => {
    if (!map.current) return;

    const source = map.current.getSource('routes') as maplibregl.GeoJSONSource | undefined;
    source?.setData({
      type: 'FeatureCollection',
      features: routes.map(route => ({
        type: 'Feature',
        properties: {},
        geometry: route,
      })),
    });
  }, [routes]);

  // update centers on addition or deletion
  useEffect(() => {
    if (!map.current) return;

    const source = map.current.getSource('centers') as maplibregl.GeoJSONSource | undefined;
    source?.setData({
      type: 'FeatureCollection',
      features: centers.map(center => ({
        type: 'Feature',
        properties: { id: center.id, name: center.name },
        geometry: JSON.parse(center.point),
      })),
    });
  }, [centers]);

  // update potholes on addition or deletion
  useEffect(() => {
    if (!map.current) return;

    const source = map.current.getSource('potholes') as maplibregl.GeoJSONSource | undefined;
    source?.setData({
      type: 'FeatureCollection',
      features: potholes.map(pothole => ({
        type: 'Feature',
        properties: { id: pothole.id },
        geometry: JSON.parse(pothole.point),
      })),
    });
  }, [potholes]);


  return <div ref={mapContainerRef} className='w-full h-screen relative' >

    <div className='absolute top-4 left-4 flex gap-4'>
      <FunctionPanel setRoutes={setRoutes} />
      <InfoPanel />
    </div>

   </div>;
};

export default Map;