const { app, BrowserWindow } = require('electron');
const { shell } = require('electron');
const express = require('express');
const path = require('path');
const crypto = require('crypto');

const CLIENT_ID = "c7da34ca7afd40888d9198ef70d30a33";
const REDIRECT_URI = "http://127.0.0.1:8888/callback";

let codeVerifier = null;

let winWidth = 1200;
let winHeight = 800;

// Initilizes the main application window
function CreateWindow()
{
    const win = new BrowserWindow({
        width: winWidth,
        height: winHeight,
        show: false,
        resizable: false,
        frame: false,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    win.loadFile('index.html');

    // F11 toggles full screen, Esc leaves it
    win.webContents.on('before-input-event', (event, input) => {
        if (input.type !== 'keyDown' || input.isAutoRepeat) return;

        const isFull = win.isFullScreen();
        if (input.key === 'F11' || (input.key === 'Escape' && isFull)) {
            event.preventDefault();
            // Windows can ignore full screen changes on a non-resizable window
            win.setResizable(true);
            win.setFullScreen(!isFull);
        }
    });

    // Lock the window size again after leaving full screen
    win.on('leave-full-screen', () => win.setResizable(false));

    win.once('ready-to-show', () => {win.show();});
    return win;
}

// Handles events once electron initilization is complete
app.whenReady().then(() => {

    // Create the Electron window
    const win = CreateWindow();

    // Prompt spotify login to start returning spotify api data
    startCallbackServer(win);
    loginToSpotify();

    // MacOS support for window creation
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0)
            CreateWindow();
    });

});

// Handles application closing
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin')
        app.quit();
});

// PKCE code challenge functions
function generateCodeVerifier(length = 64) 
{
    return crypto.randomBytes(length).toString('base64url');
}

function generateCodeChallenge(verifier) 
{
    return crypto.createHash('sha256').update(verifier).digest('base64url');
}

// Creates a callback server which allows the user to login to their spotify account
// then will callback to spotify web api to start receiving data
function startCallbackServer(mainWindow) 
{
    const server = express();

    server.get('/callback', async (req, res) => {
        const code = req.query.code;
        const error = req.query.error;

        // Checks for success
        if (error) {
            res.send('Authorization failed. You can close this tab.');
            return;
        }

        // Attempts to exchange challenge code for tokens, prompts user of success or failure
        try {
            const tokens = await exchangeCodeForTokens(code, codeVerifier);
            mainWindow.webContents.send('spotify-tokens', tokens);
            res.send('<h2>Success! You can close this tab and return to the app.</h2>');
        } 
        
        catch (err) {
            res.send('Token exchange failed. Check the console.');
        }
    });

    // Returns callback and prints to console for confirmation
    return server.listen(8888, '127.0.0.1', (err) => {
        if (err) {
            console.error('Could not start callback serverw:', err.message);
            return;
        }
        console.log('Callback server listening on port 8888');
    });
}

// Handles redirect to spotify authorization page so user can login
function loginToSpotify() {
    codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);

    // sets the permissions we want to get from user's spotify
    const scopes = [
        'user-read-currently-playing',
        'user-read-playback-state',
        'user-modify-playback-state'
    ].join(' ');

    // Creates query parameters for the url
    const params = new URLSearchParams({
        client_id: CLIENT_ID,
        response_type: 'code',
        redirect_uri: REDIRECT_URI,
        code_challenge_method: 'S256',
        code_challenge: codeChallenge,
        scope: scopes
    });

    // Create final url and open it externally
    const authUrl = `https://accounts.spotify.com/authorize?${params.toString()}`;
    shell.openExternal(authUrl); 
}

// Attempts to exchange the challenge code with the api to recieve a token
async function exchangeCodeForTokens(code, verifier) {
    const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: CLIENT_ID,
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            code_verifier: verifier
        })
    });

    // Error handling
    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Token exchange failed: ${errText}`);
    }

    return response.json();
}