import sharp from 'sharp'
import fs from 'node:fs'
const svg=Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#0b2337"/><circle cx="910" cy="307" r="240" fill="#182f43" stroke="#8b9b93" stroke-dasharray="3 5"/><g font-size="78" font-family="Liberation Serif" fill="#faf7ef"><text x="72" y="260">Anthropology,</text><text x="72" y="350">from fieldwork</text><text fill="#69d1c3" x="72" y="440">to exam day.</text></g><text x="74" y="535" fill="#e7ae78" font-family="DejaVu Sans" font-size="21" letter-spacing="3">UGC NET/JRF  ·  UPSC OPTIONAL</text></svg>`)
const image=await sharp('public/stone/handaxe.webp').resize(500,500).png().toBuffer()
await sharp(svg).composite([{input:image,left:660,top:57},{input:fs.readFileSync('public/wordmark.svg'),left:70,top:60}]).png().toFile('public/share.png')
