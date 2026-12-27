const rooms = new Map()

const DEFAULT_FEATURES = {
  videoChat: true,
  textChat: true,
  scribble: false,
  reactions: true
}

function generateRoomCode() {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let code

  do {
    code = Array.from(
      { length: 6 },
      () => characters[Math.floor(Math.random() * characters.length)]
    ).join('')
  } while (rooms.has(code))

  return code
}

function createRoom(socketId, name, features = {}) {
  const roomCode = generateRoomCode()

  const room = {
    roomCode,
    hostSocketId: socketId,
    maxGuests: 10,

    participants: [{
      socketId,
      name: name?.trim() || 'Host',
      isHost: true,
      micOn: false,
      camOn: false,
      permissions: {
        videoChat: true,
        textChat: true,
        scribble: true,
        reactions: true
      }
    }],

    features: {
      videoChat: features?.videoChat !== undefined
        ? Boolean(features.videoChat)
        : DEFAULT_FEATURES.videoChat,
      textChat: features?.textChat !== undefined
        ? Boolean(features.textChat)
        : DEFAULT_FEATURES.textChat,
      scribble: features?.scribble !== undefined
        ? Boolean(features.scribble)
        : DEFAULT_FEATURES.scribble,
      reactions: features?.reactions !== undefined
        ? Boolean(features.reactions)
        : DEFAULT_FEATURES.reactions
    },

    reactionsEnabled: true,
    messages: [],
    recentStrokes: [],

    playbackState: {
      currentTime: 0,
      duration: 0,
      paused: true,
      ended: false,
      playbackRate: 1,
      updatedAt: Date.now()
    }
  }

  rooms.set(roomCode, room)
  return room
}

function getRoom(roomCode) {
  return rooms.get(roomCode)
}

function removeRoom(roomCode) {
  rooms.delete(roomCode)
}

module.exports = {
  rooms,
  createRoom,
  getRoom,
  removeRoom
}