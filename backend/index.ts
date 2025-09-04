import express from 'express'
import pkg from 'pg'
import dotenv, { populate } from 'dotenv'
import cors from 'cors'

dotenv.config()
const { Pool } = pkg

const app = express()
app.use(cors())
app.use(express.json());

const port = 3000

const pool = new Pool()

app.get('/', async (req, res) => {
  const result = await pool.query('SELECT PostGIS_version()')
  res.send(result.rows[0])
})

app.get('/simple', async (req, res) => {
    const result = await pool.query(`
        SELECT
            osm_id,
            name,
            highway,
            ST_AsGeoJSON(way) as geom
        FROM
            planet_osm_line
        WHERE
            name is not null and
            highway is not null and
            highway not in ('footway') and
            ST_Within(
                way,
                ST_SetSRID(
                    ST_MakeBox2D(
                        ST_Point(-74.02722, 40.68394),
                        ST_Point(-73.90700, 40.8820)
                    ),
                    4326
                )
            );
    `)

    res.send(result.rows)
})

app.get('/potholes', async (req, res) => {
    const result = await pool.query(`
        SELECT id, ST_AsGeoJSON(point) as point FROM potholes    
    `)

    res.send(result.rows)
})

app.get('/centers', async (req, res) => {
    const result = await pool.query(`
        SELECT id, name, ST_AsGeoJSON(point) as point from centers    
    `)

    res.send(result.rows)
})

app.post('/report', async (req, res) => {
    const { coordinates } = req.body;
    if (typeof coordinates[0] !== 'number' || typeof coordinates[1] !== 'number') {
        res.status(400).send('Bad Input');
        return;
    } else {
        const result = await pool.query(
            `INSERT INTO potholes (point) VALUES (ST_Point($1, $2)) RETURNING id, ST_AsGeoJSON(point) as point`,
            [coordinates[0], coordinates[1]]
        );
        res.status(200).send(result.rows);
    }
})

app.post('/addCenter', async (req, res) => {
    const { coordinates, name } = req.body;
    if (typeof coordinates[0] !== 'number' || typeof coordinates[1] !== 'number') {
        res.status(400).send('Bad Input');
        return;
    } else {
        const result = await pool.query(
            `INSERT INTO centers (point, name) VALUES (ST_Point($1, $2), $3) RETURNING id, name, ST_AsGeoJSON(point) as point`,
            [coordinates[0], coordinates[1], name]
        );
        res.status(200).send(result.rows);
    }
})

app.post('/recalculateVoronoi', async (req, res) => {
    const result = await pool.query(`CALL updateVoronoi()`);
    res.status(200).send(result);
})

app.get('/getOptimal', async (req, res) => {
    const result = await pool.query(`select * from getOptimal()`);
    
    res.status(200).send(result.rows.map(row => JSON.parse(row.geojson)));
})

app.delete('/pothole/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        if (!id || isNaN(+id)) {
            return res.status(400).json({ error: 'Valid pothole ID is required' });
        }
        
        await pool.query(
            `DELETE FROM potholes WHERE id = $1`, 
            [id]
        );
        
        res.status(200).send('success');
    } catch (error) {
        console.error('Error deleting pothole:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
})

app.delete('/center/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        if (!id || isNaN(+id)) {
            return res.status(400).json({ error: 'Valid center ID is required' });
        }
        
        await pool.query(
            `DELETE FROM centers WHERE id = $1`, 
            [id]
        );
        
        res.status(200).send('success');
    } catch (error) {
        console.error('Error deleting center:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
})

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`)
})