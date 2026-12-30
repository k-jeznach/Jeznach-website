# jeznach.dev

Personal portfolio website for Konrad Jeznach, a firmware and low-level software engineer.

## Tech stack

- HTML, CSS, and vanilla JavaScript
- No build step or package dependencies
- Hosted as a static GitHub Pages site

## Run locally

From the repository root, start Python's built-in web server:

```powershell
python -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173) in a browser. Stop the server with `Ctrl+C`.

## Project structure

- `index.html` — page content and metadata
- `css/styles.css` — responsive layout and light/dark themes
- `scripts/index.js` — career timeline, navigation state, and theme toggle
- `weather/` — weather station page; `outlook-model.js` estimates rain and cloud from station readings, `scene.js` and `scene-vehicles.js` draw the pixel-art scene
- `tools/train_outlook.py` — retrains the outlook model from public airport weather reports
- `scripts/language.js` — English/Polish switch and Polish translations of the static copy
- `assets/` — image assets
- `CNAME` — custom domain used by GitHub Pages

## Deployment

GitHub Pages serves the static site; there is no build command. Configure the repository's Pages source in GitHub settings and make sure the domain in `CNAME` matches the DNS configuration for the site. Enable HTTPS in the Pages settings once the custom domain is verified.
