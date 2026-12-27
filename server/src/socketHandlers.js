const {
  rooms,
  createRoom,
  getRoom,
  removeRoom
} = require('./rooms')

const ALLOWED_REACTIONS = new Set([
  '❤️', '😂', '🔥', '👏',
  '😮', '😭', '😍', '🎉'
])

function registerSocketHandlers(io) {
  const reactionCooldowns = new Map()
  const scribbleBoards = new Map()

  function findParticipant(room, socketId) {
    return room?.participants.find(p => p.socketId === socketId)
  }

  function canUse(room, socketId, feature) {
    const participant = findParticipant(room, socketId)

    return Boolean(
      room &&
      participant &&
      room.features[feature] === true &&
      participant.permissions?.[feature] !== false
    )
  }

  io.on('connection', socket => {
    console.log('Connected:', socket.id)

    // CREATE ROOM
    socket.on('create-room', ({ name, features }, callback) => {
      const room = createRoom(socket.id, name, features)

      socket.join(room.roomCode)
      scribbleBoards.set(room.roomCode, [])

      callback?.({
        success: true,
        roomCode: room.roomCode,
        isHost: true,
        participants: room.participants,
        features: room.features,
        reactionsEnabled: room.reactionsEnabled,
        playbackState: room.playbackState,
        messages: room.messages,
        scribbleHistory: []
      })

      console.log('Room created:', room.roomCode)
    })

    // JOIN ROOM
    socket.on('join-room', ({ roomCode, name }, callback) => {
      const code = roomCode?.trim().toUpperCase()
      const room = getRoom(code)

      if (!room) {
        callback?.({ success: false, message: 'Room not found.' })
        return
      }

      if (findParticipant(room, socket.id)) {
        callback?.({ success: false, message: 'Already in this room.' })
        return
      }

      if (room.participants.length - 1 >= room.maxGuests) {
        callback?.({
          success: false,
          message: 'This room is full. Maximum 10 guests.'
        })
        return
      }

      const participant = {
        socketId: socket.id,
        name: name?.trim() || 'Guest',
        isHost: false,
        micOn: false,
        camOn: false,
        permissions: {
          videoChat: true,
          textChat: true,
          scribble: true,
          reactions: true
        }
      }

      room.participants.push(participant)
      socket.join(code)

      callback?.({
        success: true,
        roomCode: code,
        isHost: false,
        participants: room.participants,
        features: room.features,
        reactionsEnabled: room.reactionsEnabled,
        playbackState: room.playbackState,
        messages: room.messages,
        scribbleHistory: scribbleBoards.get(code) || []
      })

      socket.to(code).emit('participant-joined', participant)

      console.log(`${participant.name} joined ${code}`)
    })

    // MOVIE WEBRTC SIGNALING
    socket.on('movie-offer', ({ roomCode, targetSocketId, offer }) => {
      const room = getRoom(roomCode)

      if (!room || socket.id !== room.hostSocketId) return
      if (!findParticipant(room, targetSocketId)) return

      io.to(targetSocketId).emit('movie-offer', {
        offer,
        from: socket.id
      })
    })

    socket.on('movie-answer', ({ roomCode, targetSocketId, answer }) => {
      const room = getRoom(roomCode)

      if (!room || !findParticipant(room, socket.id)) return
      if (targetSocketId !== room.hostSocketId) return

      io.to(room.hostSocketId).emit('movie-answer', {
        answer,
        from: socket.id
      })
    })

    socket.on('movie-ice', ({ roomCode, targetSocketId, candidate }) => {
      const room = getRoom(roomCode)

      if (!room || !findParticipant(room, socket.id)) return
      if (!findParticipant(room, targetSocketId)) return

      io.to(targetSocketId).emit('movie-ice', {
        candidate,
        from: socket.id
      })
    })

    // CAMERA AND MICROPHONE WEBRTC SIGNALING
    socket.on('call-offer', ({ roomCode, targetSocketId, offer }) => {
      const room = getRoom(roomCode)

      if (!canUse(room, socket.id, 'videoChat')) return
      if (!canUse(room, targetSocketId, 'videoChat')) return

      io.to(targetSocketId).emit('call-offer', {
        offer,
        from: socket.id
      })
    })

    socket.on('call-answer', ({ roomCode, targetSocketId, answer }) => {
      const room = getRoom(roomCode)

      if (!room || !findParticipant(room, socket.id)) return
      if (!findParticipant(room, targetSocketId)) return

      io.to(targetSocketId).emit('call-answer', {
        answer,
        from: socket.id
      })
    })

    socket.on('call-ice', ({ roomCode, targetSocketId, candidate }) => {
      const room = getRoom(roomCode)

      if (!room || !findParticipant(room, socket.id)) return
      if (!findParticipant(room, targetSocketId)) return

      io.to(targetSocketId).emit('call-ice', {
        candidate,
        from: socket.id
      })
    })

    // PARTICIPANT CAMERA / MIC STATUS
    socket.on('media-state', ({ roomCode, micOn, camOn }) => {
      const room = getRoom(roomCode)
      const participant = findParticipant(room, socket.id)

      if (!participant) return

      participant.micOn = Boolean(micOn)
      participant.camOn = Boolean(camOn)

      io.to(roomCode).emit('media-state-updated', {
        socketId: socket.id,
        micOn: participant.micOn,
        camOn: participant.camOn
      })
    })

    // HOST PLAYBACK CONTROL
    socket.on('playback-update', ({ roomCode, playbackState }) => {
      const room = getRoom(roomCode)

      if (!room || socket.id !== room.hostSocketId) return
      if (!playbackState) return

      const currentTime = Number(playbackState.currentTime)
      const duration = Number(playbackState.duration)
      const playbackRate = Number(playbackState.playbackRate ?? 1)

      if (!Number.isFinite(currentTime) || currentTime < 0) return
      if (!Number.isFinite(playbackRate)) return
      if (playbackRate < 0.25 || playbackRate > 4) return

      room.playbackState = {
        currentTime,
        duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
        paused: Boolean(playbackState.paused),
        ended: Boolean(playbackState.ended),
        playbackRate,
        updatedAt: Date.now()
      }

      socket.to(roomCode).emit('playback-state', room.playbackState)
    })

    socket.on('request-playback-state', ({ roomCode }) => {
      const room = getRoom(roomCode)

      if (!room || !findParticipant(room, socket.id)) return

      socket.emit('playback-state', room.playbackState)
    })

    // TEXT CHAT
    socket.on('send-chat-message', ({ roomCode, message }, callback) => {
      const room = getRoom(roomCode)

      if (!canUse(room, socket.id, 'textChat')) {
        callback?.({
          success: false,
          message: 'Chat is disabled for you.'
        })
        return
      }

      const participant = findParticipant(room, socket.id)
      const text = String(message || '').trim().slice(0, 500)

      if (!text) return

      const chatMessage = {
        id: `${Date.now()}-${Math.random()}`,
        socketId: socket.id,
        name: participant.name,
        message: text,
        time: Date.now()
      }

      room.messages.push(chatMessage)

      if (room.messages.length > 100) {
        room.messages.shift()
      }

      io.to(roomCode).emit('new-chat-message', chatMessage)
      callback?.({ success: true })
    })

    // HOST CHANGES ROOM-WIDE FEATURE
    socket.on('set-room-feature', ({ roomCode, feature, enabled }) => {
      const room = getRoom(roomCode)

      if (!room || socket.id !== room.hostSocketId) return
      if (!(feature in room.features)) return
      if (typeof enabled !== 'boolean') return

      room.features[feature] = enabled

      io.to(roomCode).emit('room-feature-updated', {
        feature,
        enabled
      })
    })

    // HOST CHANGES INDIVIDUAL GUEST PERMISSION
    socket.on('set-guest-permission', ({ roomCode, targetSocketId, feature, enabled }) => {
      const room = getRoom(roomCode)

      if (!room || socket.id !== room.hostSocketId) return

      if (![
        'videoChat',
        'textChat',
        'scribble',
        'reactions'
      ].includes(feature)) return

      if (typeof enabled !== 'boolean') return

      const guest = findParticipant(room, targetSocketId)

      if (!guest || guest.isHost) return

      guest.permissions[feature] = enabled

      io.to(roomCode).emit('guest-permission-updated', {
        socketId: targetSocketId,
        feature,
        enabled
      })
    })

    // EMOJI REACTIONS
    socket.on('send-reaction', ({ roomCode, emoji }) => {
      const room = getRoom(roomCode)

      if (!canUse(room, socket.id, 'reactions')) return
      if (room.reactionsEnabled === false) return
      if (!ALLOWED_REACTIONS.has(emoji)) return

      const participant = findParticipant(room, socket.id)
      const now = Date.now()
      const last = reactionCooldowns.get(socket.id) || 0

      if (now - last < 350) return

      reactionCooldowns.set(socket.id, now)

      io.to(roomCode).emit('new-reaction', {
        socketId: socket.id,
        name: participant.name,
        emoji
      })
    })

    socket.on('set-room-reaction-permission', ({ roomCode, enabled }) => {
      const room = getRoom(roomCode)

      if (!room || socket.id !== room.hostSocketId) return
      if (typeof enabled !== 'boolean') return

      room.reactionsEnabled = enabled

      io.to(roomCode).emit('room-reaction-permission-updated', {
        enabled
      })
    })

    // =====================================
    // SHARED SCRIBBLE / DRAWING
    // =====================================

    socket.on('scribble-start', ({ roomCode, stroke }) => {
      const room = getRoom(roomCode)

      if (!canUse(room, socket.id, 'scribble')) return
      if (!stroke || typeof stroke.id !== 'string') return

      const color = String(stroke.color || '#ffffff')
      const width = Number(stroke.width)
      const point = stroke.points?.[0]

      if (!/^#[0-9a-fA-F]{6}$/.test(color)) return
      if (!Number.isFinite(width) || width < 1 || width > 20) return
      if (!['pen', 'eraser'].includes(stroke.tool)) return

      if (
        !point ||
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) ||
        point.x < 0 || point.x > 1 ||
        point.y < 0 || point.y > 1
      ) return

      let board = scribbleBoards.get(roomCode)

      if (!board) {
        board = []
        scribbleBoards.set(roomCode, board)
      }

      if (board.some(item => item.id === stroke.id)) return

      const safeStroke = {
        id: stroke.id.slice(0, 120),
        ownerSocketId: socket.id,
        color,
        width,
        tool: stroke.tool,
        points: [{ x: point.x, y: point.y }]
      }

      board.push(safeStroke)

      if (board.length > 200) {
        board.shift()
      }

      socket.to(roomCode).emit('scribble-stroke-started', safeStroke)
    })

    socket.on('scribble-point', ({ roomCode, strokeId, point }) => {
      const room = getRoom(roomCode)

      if (!canUse(room, socket.id, 'scribble')) return

      if (
        !point ||
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) ||
        point.x < 0 || point.x > 1 ||
        point.y < 0 || point.y > 1
      ) return

      const board = scribbleBoards.get(roomCode)
      if (!board) return

      const stroke = board.find(item => item.id === strokeId)

      if (!stroke || stroke.ownerSocketId !== socket.id) return
      if (stroke.points.length >= 5000) return

      const safePoint = { x: point.x, y: point.y }
      stroke.points.push(safePoint)

      socket.to(roomCode).emit('scribble-point-added', {
        strokeId,
        point: safePoint
      })
    })

    socket.on('scribble-undo', ({ roomCode, strokeId }) => {
      const room = getRoom(roomCode)

      if (!canUse(room, socket.id, 'scribble')) return

      const board = scribbleBoards.get(roomCode)
      if (!board) return

      const index = board.findIndex(item => item.id === strokeId)
      if (index === -1) return

      const stroke = board[index]

      if (
        stroke.ownerSocketId !== socket.id &&
        socket.id !== room.hostSocketId
      ) return

      board.splice(index, 1)

      io.to(roomCode).emit('scribble-stroke-removed', { strokeId })
    })

    socket.on('scribble-clear', ({ roomCode }) => {
      const room = getRoom(roomCode)

      if (!room || socket.id !== room.hostSocketId) return

      scribbleBoards.set(roomCode, [])
      io.to(roomCode).emit('scribble-board-cleared')
    })

    // DISCONNECT
    socket.on('disconnect', () => {
      reactionCooldowns.delete(socket.id)

      for (const [roomCode, room] of rooms.entries()) {
        const index = room.participants.findIndex(
          p => p.socketId === socket.id
        )

        if (index === -1) continue

        const participant = room.participants[index]

        if (participant.isHost) {
          io.to(roomCode).emit('host-ended-room', {
            message: 'The host ended the room.'
          })

          scribbleBoards.delete(roomCode)
          removeRoom(roomCode)
        } else {
          room.participants.splice(index, 1)

          io.to(roomCode).emit('participant-left', {
            socketId: socket.id,
            name: participant.name
          })
        }
      }

      console.log('Disconnected:', socket.id)
    })
  })
}

module.exports = registerSocketHandlers