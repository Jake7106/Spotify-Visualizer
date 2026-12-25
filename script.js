const { ipcRenderer } = require('electron');

const CLIENT_ID = "c7da34ca7afd40888d9198ef70d30a33";

let accessToken = null;
let refreshPromise = null;
let refreshToken = null;
let tokenExpiresAt = null;

ipcRenderer.on('spotify-tokens', (event, tokens) => {
    accessToken = tokens.access_token;
    refreshToken = tokens.refresh_token;
    tokenExpiresAt = Date.now() + tokens.expires_in * 1000;

    fetchCurrentlyPlaying();
    setInterval(updateProgress, 1000);
    setInterval(fetchCurrentlyPlaying, 5000);
});

// Updates an element only if it exists on the page
function setElement(id, update) {
    const el = document.getElementById(id);
    if (el) update(el);
}

let progressMs = 0;
let durationMs = 0;
let progressPercent = 0;
let is_playing = false;

// Gets the song that is currently playing on users account
async function readCurrentTrack() {

    await ensureValidToken();

    // Send http request with access token
    const res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
        headers: { Authorization: `Bearer ${accessToken}` }
    });

    // Checks if nothing is playing
    if (res.status === 204) {
        is_playing = false;
        return;
    }

    if (!res.ok) {
        console.error("Could not get current track:", res.status);
        return;
    }

    // Gets return json from the api and updates app data
    const data = await res.json();

    // No track info, for example during an ad
    if (!data.item || data.currently_playing_type !== 'track') {
        is_playing = false;
        return;
    }
    const songTitle = data.item.name;
    const songArtist = data.item.artists[0].name
    const completeTitle = `${songTitle} — ${songArtist}`;
    setElement("title", el => el.textContent = completeTitle);

const image = data.item.album.images[0]?.url;

    console.log("Spotify artwork URL:", image);
    window.updateColor?.(image);
    setElement("album-cover", el => el.src = image);
    setElement("mainbg", el => el.style.backgroundImage = `url("${image}")`);

    if (typeof window.loadAlbumArtwork === "function") {
        window.loadAlbumArtwork(image);
    } else {
        console.warn("Three.js is not ready. Queuing artwork.");
        window.pendingAlbumArtwork = image;
    }

    durationMs = data.item.duration_ms;
    setElement("total-time", el => el.textContent = convertMs(durationMs));

    progressMs = data.progress_ms;
    is_playing = data.is_playing;

    // Show the position right away, even when paused
    setElement("progress-time", el => el.textContent = convertMs(progressMs));
    setElement("sidebar-progress", el => el.style.width = `${progressMs / durationMs * 100}%`);
}

async function fetchCurrentlyPlaying() {
    try {
        await readCurrentTrack();
    } catch (err) {
        console.error('Could not update track:', err);
    }
}

// Updates the song progress locally to avoid heavy api traffic
function updateProgress()
{
    if (is_playing) 
    {
        if (progressMs < durationMs)
        {
            progressMs += 1000;
            setElement("progress-time", el => el.textContent = convertMs(progressMs));
        }

        else 
        {
            is_playing = false;
            fetchCurrentlyPlaying();
        }
    }
}

// Helper function that turns time in ms to time in minutes and seconds formatted
function convertMs(progress)
{
    const minutes = Math.floor(progress / 60000);
    const seconds = Math.floor ((progress % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

// Refreshes the token if it expires within the next minute
async function ensureValidToken() {
    if (Date.now() < tokenExpiresAt - 60000) return;

    // Share one request so two callers don't refresh at the same time
    if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => { refreshPromise = null; });
    }
    await refreshPromise;
}

async function refreshAccessToken() {
    const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: CLIENT_ID,
            grant_type: 'refresh_token',
            refresh_token: refreshToken
        })
    });

    if (!response.ok) {
        throw new Error(`Token refresh failed: ${await response.text()}`);
    }

    const tokens = await response.json();
    accessToken = tokens.access_token;
    // Spotify doesn't always send a new refresh token
    refreshToken = tokens.refresh_token || refreshToken;
    tokenExpiresAt = Date.now() + tokens.expires_in * 1000;
}