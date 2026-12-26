# MEWVIE

MEWVIE is a full-stack watch-party web application built for synchronized viewing, low-latency local media streaming, and real-time room collaboration.

## Features

- **Room Management:** Create and join isolated watch-party sessions using shareable room codes.
- **Synchronized Playback:** Host-controlled playback synchronization and playback speed adjustments.
- **Local Media Streaming:** Host-only local video streaming via WebRTC (`captureStream`).
- **Real-Time Communication:** Integrated text chat along with voice and camera support.
- **Shared Scribble Canvas:** Real-time collaborative drawing overlay (`ScribbleCanvas`).
- **Host Controls:** Live feature toggles managed by the room host.
- **Interface Controls:** Interactive companion widget (`CatCompanion`) and dark/light theme switching.

## Tech Stack

- **Frontend (`client/`):** React, Vite, Socket.IO Client
- **Backend (`server/`):** Node.js, Express, Socket.IO
- **Streaming:** WebRTC

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm

### 1. Clone the repository

    git clone https://github.com/pandeyaksht/mewvie.git
    cd mewvie

### 2. Start the backend server

    cd server
    npm install
    npm run dev

The server listens on `http://localhost:3001`.

### 3. Start the frontend client

In a separate terminal window:

    cd client
    npm install
    npm run dev

## Project Structure

    mewvie/
    ├── client/                  # React + Vite frontend
    │   └── src/
    │       ├── App.jsx
    │       ├── CatCompanion.jsx
    │       ├── ScribbleCanvas.jsx
    │       ├── ThemeToggle.jsx
    │       └── socket.js
    ├── server/                  # Node.js + Socket.IO backend
    │   └── src/
    │       ├── index.js
    │       ├── rooms.js
    │       └── socketHandlers.js
    ├── .gitignore
    └── README.md

## Author

Akshat Pandey

## License

This project is licensed under the MIT License.