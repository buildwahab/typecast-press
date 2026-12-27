import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const video = Buffer.concat(Array.from({length: 19}, (_,i) => readFileSync('media/demo.part'+String(i).padStart(2,'0'))))
if (createHash('sha256').update(video).digest('hex') !== 'd930c5582044d56700d33c39246a8c314c0a5e959e0e5f6b0837a1b4d65cb848') throw Error('Demo checksum mismatch')
writeFileSync('public/demo.mp4',video)
