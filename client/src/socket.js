import { io } from 'socket.io-client'

const serverUrl = import.meta.env.VITE_SERVER_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:3001'
    : `http://${window.location.hostname}:3001`)

const socket = io(serverUrl, {
  autoConnect: false,
  transports: ['websocket', 'polling']
})

export default socket