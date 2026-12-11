import { CHAR_COLORS, drawBitmap, hline, px, rect, vline } from './palette'

export function getLifeStage(age) {
  if (age < 5) return 'baby'
  if (age < 13) return 'child'
  if (age < 22) return 'youth'
  if (age < 35) return 'youngAdult'
  if (age < 52) return 'midlife'
  return 'senior'
}

export function getDominantFocus(focus) {
  if (!focus) return 'rest'
  let best = 'rest'
  let max = -1
  for (const [k, v] of Object.entries(focus)) {
    if (v > max) {
      max = v
      best = k
    }
  }
  return max > 0 ? best : 'rest'
}

export function getMood(stats) {
  if (!stats) return 'steady'
  const [, , health, mental] = stats
  if (mental < 32 || health < 30) return 'strained'
  if (mental < 52 || health < 48) return 'tired'
  if (mental >= 72 && health >= 65) return 'bright'
  return 'steady'
}

/**
 * Draw an animated pixel person (approx 12x22 px, anchored at bottom-center x, y).
 */
export function drawPerson(ctx, cx, bottomY, options = {}) {
  const {
    age = 24,
    year = 2000,
    activity = 'rest',
    mood = 'steady',
    frame = 0,
    facing = 1, // 1 right, -1 left
    wearMask = false,
    isElderCompanion = false,
    isChildCompanion = false,
  } = options

  const stage = isElderCompanion ? 'senior' : isChildCompanion ? 'child' : getLifeStage(age)
  const bob = Math.floor(frame / 4) % 2 === 0 ? 0 : -1
  const blink = frame % 28 === 0
  const walkStep = activity === 'grind' || activity === 'family' ? Math.floor(frame / 3) % 2 : 0

  const x = Math.floor(cx)
  const y = Math.floor(bottomY) + bob

  // Baby / toddler (ages 0-4): tiny swaddled/toddler sprite
  if (stage === 'baby') {
    rect(ctx, x - 3, bottomY, 6, 1, 'rgba(20, 30, 26, 0.24)')
    // Tiny legs/booties
    rect(ctx, x - 2, y - 3, 2, 2, '#d8b79e')
    rect(ctx, x + 1, y - 3, 2, 2, '#d8b79e')
    // Cozy romper / swaddle
    rect(ctx, x - 3, y - 7, 6, 4, '#d98a76')
    rect(ctx, x - 1, y - 7, 2, 2, '#f6f4ee')
    // Round baby head
    rect(ctx, x - 3, y - 12, 6, 5, CHAR_COLORS.skin)
    rect(ctx, x - 2, y - 13, 4, 1, CHAR_COLORS.hairYoung)
    px(ctx, x, y - 12, CHAR_COLORS.hairYoung)
    if (!blink) {
      px(ctx, x - 1, y - 10, '#202926')
      px(ctx, x + 1, y - 10, '#202926')
    }
    px(ctx, x - 2, y - 9, CHAR_COLORS.blush)
    px(ctx, x + 2, y - 9, CHAR_COLORS.blush)
    return
  }

  const scaleH = stage === 'child' ? -3 : 0

  // Hair color by age
  const hairColor =
    stage === 'senior'
      ? CHAR_COLORS.hairSilver
      : stage === 'midlife' && age >= 46
        ? CHAR_COLORS.hairGray
        : stage === 'midlife'
          ? CHAR_COLORS.hairMid
          : CHAR_COLORS.hairYoung

  // Outfit colors by era & age
  let topColor = CHAR_COLORS.hoodie20s
  let innerColor = CHAR_COLORS.shirt80s
  if (stage === 'child') {
    topColor = year < 1995 ? '#e8e4d5' : '#587867'
    innerColor = '#f6f4ee'
  } else if (stage === 'senior') {
    topColor = CHAR_COLORS.cardigan
    innerColor = CHAR_COLORS.shirt80s
  } else if (year < 1995) {
    topColor = stage === 'youth' ? CHAR_COLORS.shirt80s : CHAR_COLORS.vest80s
    innerColor = CHAR_COLORS.shirt80s
  } else if (year < 2012) {
    topColor = stage === 'youth' ? CHAR_COLORS.jacket90s : CHAR_COLORS.blazer
    innerColor = CHAR_COLORS.shirt80s
  } else {
    topColor = stage === 'youth' ? CHAR_COLORS.hoodie20s : CHAR_COLORS.blazer
    innerColor = '#e3e8e4'
  }

  // Ground shadow
  rect(ctx, x - 4, bottomY, 8, 1, 'rgba(20, 30, 26, 0.28)')

  // Legs & shoes
  const legTop = y - 6 - scaleH
  const leftLegOff = walkStep ? -1 : 0
  const rightLegOff = walkStep ? 1 : 0
  rect(ctx, x - 3 + leftLegOff, legTop, 2, 5 + scaleH, CHAR_COLORS.pantsDark)
  rect(ctx, x + 1 + rightLegOff, legTop, 2, 5 + scaleH, CHAR_COLORS.pantsMid)
  rect(ctx, x - 3 + leftLegOff, bottomY - 1, 3, 1, CHAR_COLORS.shoe)
  rect(ctx, x + 1 + rightLegOff, bottomY - 1, 3, 1, CHAR_COLORS.shoe)

  // Torso (slouched slightly if strained)
  const slouch = mood === 'strained' ? 1 : 0
  const torsoTop = y - 13 - scaleH + slouch
  rect(ctx, x - 4, torsoTop, 8, 7, topColor)
  // School backpack for child/youth
  if (stage === 'child') {
    rect(ctx, facing > 0 ? x - 6 : x + 4, torsoTop + 1, 2, 5, '#b65c4e')
  }
  // Collar / shirt detail
  rect(ctx, x - 1, torsoTop, 2, 3, innerColor)
  if (stage === 'midlife' || (stage === 'youngAdult' && activity === 'grind')) {
    // Subtle tie / lapel
    vline(ctx, x, torsoTop + 1, 4, '#b65c4e')
  }

  // Arms & activity poses
  const armWave = Math.floor(frame / 3) % 2
  if (activity === 'grind') {
    // Holding briefcase or typing
    rect(ctx, x - 5, torsoTop + 1, 1, 5, topColor)
    rect(ctx, x + 4, torsoTop + 1, 2, 4, topColor)
    px(ctx, x + 5, torsoTop + 5, CHAR_COLORS.skin)
    // Briefcase or laptop
    if (year < 2005) {
      rect(ctx, x + 4, torsoTop + 6, 5, 4, '#5a4337')
      hline(ctx, x + 5, torsoTop + 5, 3, '#3b2b22')
    } else {
      // Glowing laptop
      rect(ctx, x + 4, torsoTop + 3, 5, 3, '#394a44')
      rect(ctx, x + 5, torsoTop + 4, 3, 1, armWave ? '#e9f2ec' : '#c6ddd0')
      hline(ctx, x + 3, torsoTop + 6, 6, '#566962')
    }
  } else if (activity === 'study') {
    // Holding an open book
    rect(ctx, x - 5, torsoTop + 1, 1, 4, topColor)
    rect(ctx, x + 4, torsoTop + 1, 1, 4, topColor)
    rect(ctx, x + 2 * facing, torsoTop + 3, 6, 4, '#f6f4ee')
    vline(ctx, x + 2 * facing + 3, torsoTop + 3, 4, '#b65c4e')
    hline(ctx, x + 2 * facing, torsoTop + 7, 6, '#354d3f')
  } else if (activity === 'save') {
    // Holding coin / ledger
    rect(ctx, x - 5, torsoTop + 1, 1, 5, topColor)
    rect(ctx, x + 4, torsoTop + 1, 1, 4, topColor)
    rect(ctx, x + 4, torsoTop + 2 - armWave, 3, 3, CHAR_COLORS.gold)
    px(ctx, x + 5, torsoTop + 3 - armWave, '#fff4cc')
  } else if (activity === 'family') {
    // Holding warm bowl / shopping bag
    rect(ctx, x - 5, torsoTop + 1, 1, 4, topColor)
    rect(ctx, x + 4, torsoTop + 1, 1, 4, topColor)
    rect(ctx, x + 4, torsoTop + 5, 4, 4, '#c86c57')
    hline(ctx, x + 5, torsoTop + 4, 2, '#f0cbb0')
  } else {
    // Relaxed arms, holding tea cup
    rect(ctx, x - 5, torsoTop + 1, 1, 5, topColor)
    rect(ctx, x + 4, torsoTop + 1, 1, 4, topColor)
    rect(ctx, x + 5, torsoTop + 3, 2, 2, '#f6f4ee')
    // Rising steam
    if (frame % 8 < 4) px(ctx, x + 5, torsoTop + 1, 'rgba(255,255,255,0.65)')
    else px(ctx, x + 6, torsoTop, 'rgba(255,255,255,0.45)')
  }

  // Elder walking cane
  if (stage === 'senior' && (isElderCompanion || age >= 58)) {
    vline(ctx, x - 6, torsoTop + 4, bottomY - (torsoTop + 4), '#6b5344')
    hline(ctx, x - 7, torsoTop + 4, 2, '#6b5344')
  }

  // Head
  const headTop = torsoTop - 7
  rect(ctx, x - 3, headTop, 6, 7, CHAR_COLORS.skin)
  // Neck / chin shadow
  hline(ctx, x - 2, headTop + 6, 4, CHAR_COLORS.skinShade)

  // Hair
  rect(ctx, x - 4, headTop - 1, 8, 2, hairColor)
  rect(ctx, x - 4, headTop, 1, 4, hairColor)
  rect(ctx, x + 3, headTop, 1, 3, hairColor)
  if (stage === 'youth') {
    // Youthful fringe
    px(ctx, x - 2, headTop + 1, hairColor)
    px(ctx, x + 1, headTop + 1, hairColor)
  } else if (stage === 'senior') {
    // Soft gray sideburns
    px(ctx, x - 3, headTop + 2, CHAR_COLORS.hairSilver)
    px(ctx, x + 2, headTop + 2, CHAR_COLORS.hairSilver)
  }

  // Eyes (directional)
  const eyeX1 = facing > 0 ? x - 1 : x - 2
  const eyeX2 = facing > 0 ? x + 2 : x + 1
  if (!blink) {
    px(ctx, eyeX1, headTop + 3, '#202926')
    px(ctx, eyeX2, headTop + 3, '#202926')
  } else {
    px(ctx, eyeX1, headTop + 3, CHAR_COLORS.skinShade)
    px(ctx, eyeX2, headTop + 3, CHAR_COLORS.skinShade)
  }

  // Glasses for midlife/study/senior
  if (stage === 'senior' || (stage === 'midlife' && activity === 'study')) {
    hline(ctx, eyeX1 - 1, headTop + 2, 2, 'rgba(40,52,48,0.45)')
    hline(ctx, eyeX2, headTop + 2, 2, 'rgba(40,52,48,0.45)')
  }

  // Mask (for SARS / pandemic years) or Mouth/Blush
  if (wearMask) {
    rect(ctx, x - 2, headTop + 4, 5, 2, CHAR_COLORS.mask)
    px(ctx, x - 3, headTop + 4, '#cfd9d5')
    px(ctx, x + 3, headTop + 4, '#cfd9d5')
  } else if (mood === 'bright') {
    px(ctx, x - 2, headTop + 4, CHAR_COLORS.blush)
    px(ctx, x + 2, headTop + 4, CHAR_COLORS.blush)
    hline(ctx, x - 1, headTop + 5, 2, '#9e5d52')
  } else if (mood === 'strained') {
    // Sweat drop & frown
    px(ctx, x - 5, headTop + 1 + (frame % 6 > 2 ? 1 : 0), CHAR_COLORS.sweat)
    hline(ctx, x - 1, headTop + 5, 2, '#6d5852')
  } else if (mood === 'tired') {
    px(ctx, eyeX1, headTop + 4, '#b89485')
    px(ctx, eyeX2, headTop + 4, '#b89485')
  }
}

/**
 * Small crisp 7x7 icons for floating particles & badges
 */
export const ICONS = {
  heart: [
    '.r.r.',
    'rrrrr',
    'rrrrr',
    '.rrr.',
    '..r..',
  ],
  coin: [
    '.ggg.',
    'gyyyg',
    'gygyg',
    'gyyyg',
    '.ggg.',
  ],
  house: [
    '..a..',
    '.aaa.',
    'aaaaa',
    '.pwp.',
    '.ppp.',
  ],
  bolt: [
    '..yy.',
    '.yy..',
    'yyyy.',
    '..yy.',
    '.yy..',
  ],
  book: [
    'tt.tt',
    'tp.pt',
    'tp.pt',
    'ttttt',
  ],
  star: [
    '..y..',
    'yyyyy',
    '.yyy.',
    'y...y',
  ],
}

export function drawIcon(ctx, name, x, y) {
  const rows = ICONS[name]
  if (!rows) return
  drawBitmap(ctx, x, y, rows, {
    r: '#c85c4e',
    g: '#c8973e',
    y: '#f2d06b',
    a: '#b65c4e',
    p: '#f6f4ee',
    w: '#5c7263',
    t: '#354d3f',
  })
}

/**
 * Draw Hong Kong tram / MTR or Mainland bicycle / HSR passing in the background
 */
export function drawTransit(ctx, region, year, x, y, p) {
  const ox = Math.floor(x)
  const oy = Math.floor(y)
  if (region === 'hk') {
    if (year < 1998) {
      // Classic HK double-decker tram
      rect(ctx, ox, oy - 9, 18, 9, '#355846')
      rect(ctx, ox + 1, oy - 8, 16, 3, '#e8ede7')
      for (let i = 0; i < 4; i++) {
        rect(ctx, ox + 2 + i * 4, oy - 8, 2, 2, p.windowLit)
        rect(ctx, ox + 2 + i * 4, oy - 4, 2, 2, p.windowLit)
      }
      hline(ctx, ox + 2, oy, 14, p.ink)
      vline(ctx, ox + 9, oy - 12, 3, p.ink)
    } else {
      // Sleek MTR train
      rect(ctx, ox, oy - 6, 34, 6, '#d8dfd9')
      hline(ctx, ox, oy - 3, 34, '#b65c4e')
      for (let i = 0; i < 7; i++) {
        rect(ctx, ox + 2 + i * 4, oy - 5, 3, 2, p.windowLit)
      }
      hline(ctx, ox + 1, oy, 32, p.ink)
    }
  } else {
    if (year < 2002) {
      // Classic Mainland bicycle + rider silhouette
      rect(ctx, ox + 1, oy - 3, 3, 3, p.ink)
      px(ctx, ox + 2, oy - 2, p.ground)
      rect(ctx, ox + 8, oy - 3, 3, 3, p.ink)
      px(ctx, ox + 9, oy - 2, p.ground)
      hline(ctx, ox + 3, oy - 4, 6, '#354d3f')
      rect(ctx, ox + 4, oy - 8, 3, 4, '#5a6e63')
      rect(ctx, ox + 5, oy - 10, 2, 2, CHAR_COLORS.skin)
    } else {
      // High-speed rail (CRH / Fuxing)
      rect(ctx, ox, oy - 5, 38, 5, '#eef1ed')
      px(ctx, ox + 38, oy - 3, '#eef1ed')
      px(ctx, ox + 38, oy - 2, '#eef1ed')
      hline(ctx, ox, oy - 2, 37, '#b65c4e')
      for (let i = 0; i < 8; i++) {
        rect(ctx, ox + 2 + i * 4, oy - 4, 3, 1, p.teal)
      }
    }
  }
}

export function drawCloud(ctx, x, y, color) {
  const ox = Math.floor(x)
  const oy = Math.floor(y)
  rect(ctx, ox + 3, oy, 10, 2, color)
  rect(ctx, ox, oy + 2, 16, 3, color)
  rect(ctx, ox + 2, oy + 5, 11, 1, color)
}
