# Spotify-Visualizer
A custom Spotify player that displays the current song playing on your connected Spotify account.

 ## Requirements

- [Node.js](https://nodejs.org) 22.12 or newer (includes npm)
- [Git](https://git-scm.com/downloads)
- A Spotify Premium account (needed to own a development-mode app)

### 1. Download the project

```
git clone https://github.com/Jake7106/Spotify-Visualizer.git
cd Spotify-Visualizer
```

### 2. Install packages

```
npm install
```

### 3. Create a Spotify app

1. Sign in to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Click **Create app** and enter a name and description.
3. Add this redirect URI exactly: `http://127.0.0.1:8888/callback`
4. Select **Web API**, then save.
5. Copy the **Client ID** from the app's settings.
6. If you'll log in with a different Spotify account, add it under **User Management**.

### 4. Add your Client ID

Replace the `CLIENT_ID` value near the top of **both** `main.js` and `script.js`:

```js
const CLIENT_ID = "your-client-id-here";
```

## Running the app

```
npm start
```

On Windows you can also double-click `run.bat`.

Your browser opens a Spotify login page. Approve it, close the tab, and return to the app. Then play a song on any of your devices.

## Controls

| Key | Action |
|---|---|
| F11 | Toggle full screen |
| Esc | Leave full screen |
| 1 | Default colors |
| 2 | Album colors |

## Credits

Water normal map from the three.js examples (MIT License).

## License

ISC. See the [LICENSE](LICENSE) file.
