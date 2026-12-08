# PUP QC Campus Planner

A browser-based planning tool for the Polytechnic University of the Philippines, Quezon City Branch. The starter design is a fictional concept drawn to sample dimensions. Its structures and boundary do not depict the actual campus.

## Run locally

Use Node.js 24 and npm. Run these commands from this folder.

    npm ci
    npm run dev

Run `npm run build` for TypeScript checks and a production bundle in `dist/`. Run `npm run preview` to serve that bundle locally.

## Edit a layout

- Choose **New** to start with a blank rectangular site or the fictional courtyard concept. Click a library card to add it at the site center, or drag it to a specific location.
- Select an object to move, resize or rotate it. Shift-click to select multiple objects. Use the inspector for measurements, alignment, grouping, access markers, layer order and visibility.
- Use the canvas tools to pan, measure, draw a building footprint, draw a pathway with turns or outline the campus boundary. Click or tap to add vertices, then choose **Finish drawing**. Use **Undo point** to correct the outline before finishing. Pathways start 2 meters wide. Use **Settings** to change grid spacing, units and background opacity, position or scale. Uploaded backgrounds use meters per pixel.
- The Buildings library includes Gymnasium, circular chapel-style Rizal Hall, a separate Student lounge, Academic building (2 floors), Psychology building (3 floors), Computer lab, AVR and two office buildings. Place them using a reference map. Preset dimensions and heights are editable estimates. Floor count controls the facade bands in 3D.
- Switch to **3D View** to orbit, zoom and pan around the same layout. Building and landscaping models are procedural and use the dimensions from the inspector. 3D requires browser WebGL.
- A red outline indicates overlapping oriented footprints. Statistics estimate occupied area using a sampled union clipped to the boundary. Small footprints can fall between samples.
- **Open** manages local projects. **Compare layouts** shows side-by-side statistics. **Export** offers JSON backups and overhead SVG, PNG and PDF snapshots. Use **Import** to restore a JSON backup.

| Shortcut | Action |
| --- | --- |
| V / H / M | Select, pan or measure |
| Shift-click | Toggle selection |
| Arrow keys | Move selected unlocked objects |
| Delete or Backspace | Delete selected unlocked objects |
| Ctrl/Cmd + A, C, V, D | Select all, copy, paste, duplicate |
| Ctrl/Cmd + Z, Shift+Z | Undo, redo |
| Ctrl/Cmd + S | Save |

Projects autosave to IndexedDB. Theme preference uses localStorage. Clearing site data removes local projects. Export JSON to back up work or transfer it to another device. No login, service, API key or subscription is required.

## Map references

Use the [PUP Quezon City branch page](https://www.pup.edu.ph/quezoncity/) and [OpenStreetMap](https://www.openstreetmap.org/search?query=Polytechnic%20University%20of%20the%20Philippines%20Quezon%20City) to locate public reference material. OpenStreetMap data is credited to [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). This project ships with procedural shapes and a fictional site. When uploading public satellite imagery, maps or blueprints, confirm reuse terms and carry the provider's attribution into any shared output.

## Deploy to GitHub Pages

Create a dedicated public GitHub repository and put the **contents of this folder**, including the hidden `.github` directory, at its repository root. In **Settings → Pages**, set the source to **GitHub Actions**. Push to `main` to run the deployment workflow. Once it succeeds, the site is available at `https://<github-username>.github.io/<repository-name>/`.

The Vite build uses relative asset paths and a single page, so it works under the repository path without a router or backend.
