/**
 * Generator ikon launcher & splash SIMADIN dari logo madrasah.
 * Output: semua densitas mipmap + adaptive icon (v26+).
 * Jalankan dari root repo: node scripts/gen-simadin-icons.mjs
 */
import sharp from 'sharp'
import { mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const LOGO = '/tmp/apk-inspect/logo-simadin.png' // 572x572 RGBA
const RES = 'mobile/android/app/src/main/res'

const FOREGROUND = [ // adaptive icon 108dp canvas per densitas
  ['mdpi', 108], ['hdpi', 162], ['xhdpi', 216], ['xxhdpi', 324], ['xxxhdpi', 432],
]
const LAUNCHER = [ // legacy 48dp
  ['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192],
]

async function main() {
  if (!existsSync(LOGO)) throw new Error('Logo tidak ditemukan: ' + LOGO)
  mkdirSync(RES, { recursive: true })

  // 1) Adaptive foreground: logo di tengah kanvas transparan (safe zone ~61%)
  for (const [dpi, size] of FOREGROUND) {
    const crest = Math.round(size * 0.58)
    await sharp(LOGO)
      .resize(crest, crest)
      .toBuffer()
      .then((buf) =>
        sharp({
          create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
        })
          .composite([{ input: buf, gravity: 'centre' }])
          .png()
          .toFile(join(RES, `mipmap-${dpi}`, 'ic_launcher_foreground.png'))
      )
    console.log(`foreground mipmap-${dpi} ${size}px ok`)
  }

  // 2) Legacy launcher: latar putih penuh + logo 76%
  for (const [dpi, size] of LAUNCHER) {
    const crest = Math.round(size * 0.76)
    const crestBuf = await sharp(LOGO).resize(crest, crest).png().toBuffer()
    await sharp({
      create: { width: size, height: size, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
    })
      .composite([{ input: crestBuf, gravity: 'centre' }])
      .png()
      .toFile(join(RES, `mipmap-${dpi}`, 'ic_launcher.png'))
    console.log(`launcher mipmap-${dpi} ${size}px ok`)
  }

  // 3) Round launcher: lingkaran putih + logo 76%
  for (const [dpi, size] of LAUNCHER) {
    const crest = Math.round(size * 0.76)
    const crestBuf = await sharp(LOGO).resize(crest, crest).png().toBuffer()
    const r = size / 2
    const circleMask = Buffer.from(
      `<svg width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`
    )
    await sharp({
      create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .composite([
        { input: circleMask, blend: 'over' },
        { input: crestBuf, gravity: 'centre' },
      ])
      .png()
      .toFile(join(RES, `mipmap-${dpi}`, 'ic_launcher_round.png'))
    console.log(`round mipmap-${dpi} ${size}px ok`)
  }

  // 4) Splash logo (bitmap tengah splash pra-v31) + v31 memakai foreground
  const splashBuf = await sharp(LOGO).resize(192, 192).png().toBuffer()
  await sharp({
    create: { width: 192, height: 192, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: splashBuf, gravity: 'centre' }])
    .png()
    .toFile(join(RES, 'mipmap-xxxhdpi', 'splash_logo.png'))
  console.log('splash_logo ok')

  console.log('SELESAI — semua ikon digenerate dari logo madrasah')
}

main().catch((e) => { console.error(e); process.exit(1) })
