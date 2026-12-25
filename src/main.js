// These two IDs must match the ESP32 sketch
const SERVICE = '7a1e0001-4c5b-4d8a-9f0e-2b6c1a9d5e10'
const COMMAND = '7a1e0002-4c5b-4d8a-9f0e-2b6c1a9d5e10'
const SKIP = 3 // the mp3 begins with 3 s of count-in beeps, not needed here

const $ = id => document.getElementById(id)
const status = t => ($('status').textContent = t)
let device, command, ctx, buffer, source, startedAt = 0

async function loadAudio() {
  ctx ??= new AudioContext()
  await ctx.resume()
  if (!buffer) {
    const res = await fetch('/show.mp3')
    buffer = await ctx.decodeAudioData(await res.arrayBuffer())
  }
}

function setConnected(on) {
  $('play').disabled = $('stop').disabled = !on
  status(on ? 'CONNECTED' : 'NOT CONNECTED')
}

function stopSound() {
  source?.stop()
  source = null
  $('bar').value = 0
}

$('connect').onclick = async () => {
  if (!navigator.bluetooth) return status('USE CHROME OR EDGE')
  try {
    await loadAudio()
    status('SEARCHING...')
    device = await navigator.bluetooth.requestDevice({ filters: [{ name: 'XMAS-SHOW' }, { services: [SERVICE] }], optionalServices: [SERVICE] })
    device.ongattserverdisconnected = () => { stopSound(); setConnected(false) }
    const server = await device.gatt.connect()
    const service = await server.getPrimaryService(SERVICE)
    command = await service.getCharacteristic(COMMAND)
    setConnected(true)
  } catch (e) {
    console.error(e)
    status('CONNECT FAILED')
  }
}

const send = c => command.writeValueWithResponse(new TextEncoder().encode(c))

$('play').onclick = async () => {
  $('play').disabled = true
  try {
    await loadAudio()
    stopSound()
    await send('1') // screens start now
    const wait = Number($('delay').value) / 1000
    source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    startedAt = ctx.currentTime + wait
    // positive delay: sound starts later; negative: skip into the sound
    source.start(ctx.currentTime + Math.max(wait, 0), SKIP + Math.max(-wait, 0))
    source.onended = () => { source = null; status('CONNECTED') }
    status('PLAYING')
  } catch (e) {
    console.error(e)
    status('PLAY FAILED')
  }
  $('play').disabled = !device?.gatt.connected
}

$('stop').onclick = async () => {
  if (source) source.onended = null
  stopSound()
  await send('0')
  status('CONNECTED')
}

$('delay').value = localStorage.getItem('delay') ?? 0
$('ms').textContent = $('delay').value
$('delay').oninput = e => {
  $('ms').textContent = e.target.value
  localStorage.setItem('delay', e.target.value)
}

// blocky night world, drawn on a tiny canvas and scaled up
const canvas = $('world'), g = canvas.getContext('2d')
let W, H, flakes, stars
function resize() {
  W = canvas.width = Math.ceil(innerWidth / 4)
  H = canvas.height = Math.ceil(innerHeight / 4)
  const spot = n => Array.from({ length: n }, () => [Math.random() * W, Math.random() * H, 0.15 + Math.random() * 0.4])
  flakes = spot(90); stars = spot(50)
}
addEventListener('resize', resize)
resize()
const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h) }
const noise = (x, y) => Math.abs((x * 73 + y * 151) % 17)

function tree(x, base) {
  box('#5b3a1e', x - 3, base - 10, 6, 10)
  for (const [w, y] of [[34, 18], [26, 26], [18, 34], [10, 42]]) {
    box('#1f6b3a', x - w / 2, base - y, w, 8)
    box('#eef6ff', x - w / 2, base - y, w, 2)
  }
  const on = Math.floor(Date.now() / 400) % 2
  box(on ? '#ff4d4d' : '#ffd23f', x - 9, base - 22, 3, 3)
  box(on ? '#ffd23f' : '#4dd2ff', x + 6, base - 30, 3, 3)
  box('#ffd23f', x - 3, base - 48, 6, 6)
}

function frame(time) {
  box('#0d1233', 0, 0, W, H)
  stars.forEach(([x, y], i) => { if ((time / 500 + i) % 7 > 1) box('#8fa3d9', x, y * 0.7, 1, 1) })
  box('#f4f1c9', W - 34, 12, 18, 18)
  box('#d9d4a0', W - 30, 17, 5, 5)
  const ground = H - 32
  tree(24, ground); tree(W - 24, ground)
  for (let x = 0; x < W; x += 16)
    for (let y = ground; y < H; y += 16)
      for (let a = 0; a < 16; a += 4)
        for (let b = 0; b < 16; b += 4) {
          const n = noise(x + a, y + b)
          const top = y === ground && b < (n > 8 ? 8 : 4)
          box(top ? (n > 5 ? '#ffffff' : '#dbe9f7') : ['#7a5230', '#8a5f39', '#664327'][n % 3], x + a, y + b, 4, 4)
        }
  for (const f of flakes) {
    f[1] = (f[1] + f[2]) % H
    box('#fff', f[0], f[1], 1, 1)
  }
  if (source) $('bar').value = Math.max(0, ctx.currentTime - startedAt) / (buffer.duration - SKIP)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
