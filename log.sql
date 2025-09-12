CREATE OR REPLACE PROCEDURE updateVoronoi()
LANGUAGE plpgsql
AS $$
BEGIN
  -- Step 1: Generate Voronoi polygons with a bounding box
  WITH
    bbox AS (
      SELECT ST_SetSRID(ST_MakeEnvelope(-74.1, 40.6, -73.7, 40.9), 4326) AS geom
    ),
    collected AS (
      SELECT ST_Collect(point) AS geom
      FROM centers
    ),
    voronoi_raw AS (
      SELECT (ST_Dump(ST_VoronoiPolygons(collected.geom, 0, bbox.geom))).geom AS polygon
      FROM collected, bbox
    ),
    matched AS (
      -- Match each polygon to the closest center
      SELECT
        c.id AS center_id,
        v.polygon
      FROM
        voronoi_raw v
      JOIN LATERAL (
        SELECT id
        FROM centers
        ORDER BY v.polygon <-> point
        LIMIT 1
      ) c ON true
    )
  -- Step 2: Update each matched center with its polygon
  UPDATE centers
  SET voronoi = m.polygon
  FROM matched m
  WHERE centers.id = m.center_id;
END;
$$;



-----------------------

CREATE OR REPLACE FUNCTION set_vertex_id()
RETURNS TRIGGER AS $$
BEGIN
    -- Find the nearest vertex and set vertex_id
    SELECT w.id INTO NEW.vertex_id
    FROM ways_vertices_pgr w
    ORDER BY NEW.point <-> w.the_geom
    LIMIT 1;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER trigger_set_pothole_vertex_id
    BEFORE INSERT ON potholes
    FOR EACH ROW
    EXECUTE FUNCTION set_vertex_id();

CREATE TRIGGER trigger_set_center_vertex_id
    BEFORE INSERT ON centers
    FOR EACH ROW
    EXECUTE FUNCTION set_vertex_id();
	


create or replace function getOptimal()
returns table(geojson text)
language plpgsql
as $$
begin
DROP TABLE IF EXISTS temp_vertices;
CREATE TEMP TABLE temp_vertices AS
-- Get all points (both centers and potholes) and group them by centerId
with pois as (
	SELECT 
		c.id AS centerId,
		p.point as poi
	FROM potholes p
	JOIN centers c ON ST_Contains(c.voronoi, ST_SetSRID(p.point, 4326))
	UNION ALL
	select id as centerId, point as poi
	from centers
)
-- Find the associated vertexId to a point geometry
select pois.centerId, array_agg(w.id) as vertexIds
from pois
join lateral (
	select id
	from ways_vertices_pgr
	order by pois.poi <-> the_geom
	limit 1
) w on true
group by centerId;

return query
-- calculate TSP order using a star cost matrix
with tsporder as (
	select vertices.centerId, tsp.seq, tsp.node
	from temp_vertices vertices
	join lateral (
		SELECT * FROM pgr_TSP (
			'SELECT * FROM pgr_aStarCostMatrix (
				''SELECT gid as id, source, target, cost, reverse_cost, x1, y1, x2, y2 FROM ways'',
				(SELECT vertexIds FROM temp_vertices WHERE centerId = ' || vertices.centerId || '),
				false
			)'
		)
	) tsp on true
),
-- create node pairings to calculate shortest path
pairs as (
	SELECT centerid, from_seq, from_node, to_node
	FROM (
	  SELECT 
	    centerid,
	    seq as from_seq, 
	    node as from_node, 
	    LEAD(node) OVER (PARTITION BY centerid ORDER BY seq) as to_node
	  FROM tsporder
	)
	WHERE to_node IS NOT NULL
),
-- calculate shortest path
paths as (
	select p.*, r.edge from pairs p
	join lateral (
		SELECT * FROM pgr_aStar(
		  'SELECT gid as id, source, target, cost, reverse_cost, x1, y1, x2, y2 FROM ways',
		  from_node, to_node, false
		)
	) r on true
)
-- get final output as geojson
select ST_AsGeoJSON(g.the_geom) as geojson from paths
join lateral (
	select the_geom from ways w where w.gid = edge
) g on true;

end;
$$;