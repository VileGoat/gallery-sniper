# Gallery Sniper

A 3D browser game for 2 to 16 players. Snipers in helicopters hunt spies hiding in a gallery crowd.

## Game modes
- **Original**: playable. A new random map every round (2 or 3 floors), 3 to 10 objectives, optional security guards.

| Players | Snipers | Guards |
|---|---|---|
| 2 | 1 | 0 |
| 3 to 8 | 1 | 1 |
| 9 to 12 | 1 | 2 |
| 13 to 16 | 2 (or 1) | 1 (or 2) |

Everyone else is a spy.

## Put it online (free, GitHub Pages)
1. Create a GitHub repository and upload everything in this folder, keeping the folders.
2. In the repository: Settings > Pages > Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Share the link GitHub shows. One player creates a room, the others join with the code.

GitHub Pages only hosts files, so online play goes through free public relay servers.

## Testing
Open `test.html` for a solo sandbox: pick a role, map size and objectives, add fake spies, and use shortcuts. Leave out `test.html` and `js/testing.js` if you do not want visitors to use it.

## Run your own back end (optional)
    cd server
    npm install
    npm start
Then open http://localhost:3000. To let friends on the internet use it, deploy the whole folder to a Node host.

## Files
| File | What it does |
|---|---|
| index.html, css/style.css | Page and look |
| js/settings.js | Numbers to tweak |
| js/level.js, js/scene.js | Map and 3D building |
| js/characters.js, js/sound.js | Models, animation, sounds |
| js/modes/original/ | Original mode: rules and security guard, run by the host's browser |
| js/modes/escape/ | The Escape (not playable yet) |
| js/network.js, js/lobby.js | Rooms, roles, disconnects |
| js/client.js, js/controls.js, js/main.js | Display, input, cameras |
| server/server.js | Optional relay and web server |
| sounds/ | Crowd noise recording |
| vendor/ | three.js and MQTT.js libraries (MIT) |
