## GIS Incident Routing System

<img width="600" height="400" alt="image" src="https://github.com/user-attachments/assets/e4c79d70-2fe9-432c-87b2-e99e8e390a71" />

  
  
**Quickstart**:
from the project directory, run `docker compose up`

**Description**: This tool calculates optimal routes between incident points and service centers. It divides the space based on proximity to a center, and all incident points in a division will be used in a calculation for finding an optimal route from the service center to each point.
Applications span from repairing potholes to package delivery to maintenance requests, as well as any other logistic-heavy task.

**Stack**:  
Frontend: React, MapLibre GL, TailwindCSS, Turf  
Backend: Node.js, Express  
Database: PostgreSQL, pgRouting, PostGIS  

Resources: geofabrik, maptiler

