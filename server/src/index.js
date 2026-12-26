const express = require('express')
const http = require('http')
const cors = require('cors')
const { Server } = require('socket.io')

const registerSocketHandlers = require('./socketHandlers')

const app = express()

app.use(cors({ origin: true }))
app.use(express.json())

const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: true,
    methods: ['GET', 'POST']
  }
})

app.get('/', (req, res) => {
  res.send('Watch Party Server is running!')
})

registerSocketHandlers(io)

const PORT = 3001

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Watch Party server running on port ${PORT}`)
})