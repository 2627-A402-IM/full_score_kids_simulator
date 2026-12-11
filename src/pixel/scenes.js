import { PALETTES, CHAR_COLORS, hline, px, rect, vline } from './palette'
import { drawCloud, drawIcon, drawPerson, drawTransit, getDominantFocus, getMood } from './sprites'

export function classifyDilemma(card) {
  if (!card) return 'work'
  const en = (card.title?.en || '').toLowerCase()
  const age = card.age
  if (en.includes('hkcee') || en.includes('dse') || en.includes('gaokao') || en.includes('exam') || en.includes('retrain') || en.includes('tutoring') || en.includes('school') || en.includes('olympiad') || en.includes('secondary')) {
    return 'exam'
  }
  if (en.includes('housing') || en.includes('buying') || en.includes('rent') || en.includes('ownership') || en.includes('mortgage')) {
    return 'housing'
  }
  if (en.includes('sars') || en.includes('care') || en.includes('hospital') || en.includes('medical')) {
    return 'care'
  }
  if (en.includes('allowance') || en.includes('education') || en.includes('4-2-1') || en.includes('family') || en.includes('childhood') || en.includes('home')) {
    return 'family'
  }
  if (age === 17 || age === 12) return 'exam'
  if (age === 6) return 'family'
  return 'work'
}

export function isShockYear(region, year) {
  const hkShocks = [1984, 1997, 2003, 2008, 2019, 2023]
  const cnShocks = [1998, 2020, 2021]
  return region === 'hk' ? hkShocks.includes(year) : cnShocks.includes(year)
}

export function isPandemicYear(region, year) {
  return (region === 'hk' && (year === 2003 || year === 2020 || year === 2021)) ||
    (region === 'cn_urban' && (year === 2020 || year === 2021))
}

function selectPalette(year, activity, mood, shock) {
  if (shock || mood === 'strained') return PALETTES.overcast
  if (activity === 'grind' && year >= 2005) return PALETTES.night
  if (activity === 'study' || mood === 'tired') return PALETTES.dusk
  return PALETTES.warmDay
}

function drawSky(ctx, w, groundY, p, frame, isNight) {
  const band1 = Math.floor(groundY * 0.38)
  const band2 = Math.floor(groundY * 0.72)
  rect(ctx, 0, 0, w, band1, p.skyTop)
  rect(ctx, 0, band1, w, band2 - band1, p.skyMid)
  rect(ctx, 0, band2, w, groundY - band2, p.skyBot)

  // Sun or moon
  const sx = w - 26
  const sy = 10
  rect(ctx, sx, sy, 8, 8, p.sun)
  if (isNight) {
    rect(ctx, sx + 2, sy, 6, 6, p.skyTop)
    // Twinkling stars
    const stars = [[18, 7], [44, 11], [76, 6], [108, 13], [142, 8]]
    stars.forEach(([x, y], i) => {
      if ((frame + i * 5) % 14 > 3) px(ctx, x, y, '#f4edd6')
    })
  } else {
    // Drifting clouds
    const c1 = ((frame * 0.35) % (w + 28)) - 20
    const c2 = (((frame * 0.22) + 75) % (w + 28)) - 20
    drawCloud(ctx, c1, 9, p.cloud)
    drawCloud(ctx, c2, 16, p.cloud)
  }
}

function drawSkyline(ctx, w, groundY, region, year, p, frame) {
  const modern = year >= 2005
  const midEra = year >= 1992 && year < 2005

  // Distant mountain / horizon silhouette (Victoria Peak for HK, subtle hills for CN)
  if (region === 'hk') {
    for (let x = 0; x < w; x += 2) {
      const ridge = Math.floor(Math.sin(x * 0.045) * 6 + Math.cos(x * 0.02) * 4 + 14)
      rect(ctx, x, groundY - ridge - 8, 2, ridge + 8, p.farBuild)
    }
  } else {
    rect(ctx, 0, groundY - 14, w, 14, p.farBuild)
  }

  if (region === 'hk') {
    // Hong Kong skyline: estate blocks + iconic towers + neon signs
    const towers = modern
      ? [
          [6, 30, 12], [20, 44, 11], [34, 36, 13], [52, 52, 12],
          [68, 38, 14], [88, 46, 11], [104, 34, 14], [122, 48, 13], [139, 32, 15],
        ]
      : [
          [8, 24, 15], [26, 30, 14], [44, 22, 16], [66, 34, 13],
          [84, 26, 16], [106, 28, 15], [126, 22, 18],
        ]

    towers.forEach(([bx, bh, bw], idx) => {
      const col = idx % 2 === 0 ? p.midBuild : p.nearBuild
      rect(ctx, bx, groundY - bh, bw, bh, col)
      // Bank of China / spire accent on tall modern tower
      if (modern && bh >= 48) {
        vline(ctx, bx + Math.floor(bw / 2), groundY - bh - 7, 7, col)
        if (frame % 10 < 5) px(ctx, bx + Math.floor(bw / 2), groundY - bh - 8, p.accent)
      }
      // Windows
      for (let wy = groundY - bh + 3; wy < groundY - 6; wy += 4) {
        for (let wx = bx + 2; wx < bx + bw - 2; wx += 3) {
          const lit = ((wx * 7 + wy * 3 + idx * 11) % 5) === 0 || (p === PALETTES.night && ((wx + wy) % 3 === 0))
          px(ctx, wx, wy, lit ? p.windowLit : p.windowDim)
        }
      }
    })

    // Classic HK overhanging neon sign in 1980s-2000s
    if (year < 2012) {
      const flicker = frame % 16 !== 0
      rect(ctx, 18, groundY - 22, 12, 6, flicker ? p.accent : p.nearBuild)
      if (flicker) hline(ctx, 20, groundY - 19, 8, '#fff4dc')
      rect(ctx, 126, groundY - 26, 10, 5, flicker ? '#4d8270' : p.nearBuild)
    }

    // Subtle harbour water strip
    rect(ctx, 0, groundY - 4, w, 4, '#506b68')
    const waveOff = Math.floor(frame / 3) % 6
    for (let x = waveOff; x < w; x += 12) {
      hline(ctx, x, groundY - 3, 4, p.windowLit)
    }
  } else {
    // Mainland China urban skyline
    if (!modern && !midEra) {
      // 1980s: Factory chimneys + danwei blocks
      const blocks = [
        [6, 18, 22], [32, 22, 24], [64, 16, 20], [92, 24, 26], [124, 20, 24],
      ]
      blocks.forEach(([bx, bh, bw], idx) => {
        rect(ctx, bx, groundY - bh, bw, bh, idx % 2 === 0 ? p.midBuild : p.nearBuild)
        hline(ctx, bx - 1, groundY - bh, bw + 2, p.accent) // brick roof trim
        for (let wy = groundY - bh + 4; wy < groundY - 4; wy += 4) {
          for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) {
            rect(ctx, wx, wy, 2, 2, (wx + wy) % 6 === 0 ? p.windowLit : p.windowDim)
          }
        }
      })
      // Factory chimney + animated smoke
      rect(ctx, 52, groundY - 34, 5, 34, p.nearBuild)
      hline(ctx, 51, groundY - 34, 7, p.accent)
      const puff = Math.floor(frame / 4) % 4
      rect(ctx, 53 + puff, groundY - 38 - puff, 4, 3, p.cloud)
      rect(ctx, 57 + puff, groundY - 41 - puff, 5, 2, p.cloud)
    } else if (midEra) {
      // 1990s-2004: Booming construction cranes + rising apartment blocks
      const blocks = [
        [8, 28, 18], [30, 36, 16], [54, 24, 20], [82, 40, 18], [108, 30, 16], [130, 34, 18],
      ]
      blocks.forEach(([bx, bh, bw], idx) => {
        rect(ctx, bx, groundY - bh, bw, bh, idx % 2 === 0 ? p.midBuild : p.nearBuild)
        for (let wy = groundY - bh + 3; wy < groundY - 4; wy += 4) {
          for (let wx = bx + 2; wx < bx + bw - 2; wx += 4) {
            rect(ctx, wx, wy, 2, 2, (wx + idx) % 5 === 0 ? p.windowLit : p.windowDim)
          }
        }
      })
      // Construction crane
      vline(ctx, 64, groundY - 48, 24, p.accent)
      hline(ctx, 52, groundY - 48, 26, p.accent)
      const hookY = groundY - 46 + (Math.floor(frame / 4) % 4)
      vline(ctx, 73, groundY - 48, hookY - (groundY - 48), p.ink)
      rect(ctx, 72, hookY, 3, 2, p.windowLit)
    } else {
      // 2005+: Modern sleek CBD skyline + Oriental Pearl silhouette
      const towers = [
        [6, 32, 14], [24, 46, 13], [42, 36, 15], [62, 50, 14],
        [82, 40, 14], [122, 44, 15], [140, 34, 14],
      ]
      towers.forEach(([bx, bh, bw], idx) => {
        rect(ctx, bx, groundY - bh, bw, bh, idx % 2 === 0 ? p.midBuild : p.nearBuild)
        for (let wy = groundY - bh + 3; wy < groundY - 4; wy += 3) {
          for (let wx = bx + 2; wx < bx + bw - 2; wx += 3) {
            px(ctx, wx, wy, ((wx + wy + idx) % 4 === 0) ? p.windowLit : p.windowDim)
          }
        }
      })
      // Oriental Pearl / TV Tower landmark
      const tx = 108
      vline(ctx, tx, groundY - 54, 54, p.nearBuild)
      vline(ctx, tx - 3, groundY - 20, 20, p.nearBuild)
      vline(ctx, tx + 3, groundY - 20, 20, p.nearBuild)
      rect(ctx, tx - 3, groundY - 28, 7, 6, p.accent)
      rect(ctx, tx - 2, groundY - 44, 5, 5, p.accent)
      if (frame % 8 < 4) px(ctx, tx, groundY - 55, p.windowLit)
    }
  }
}

function drawRain(ctx, w, h, frame) {
  ctx.fillStyle = 'rgba(220, 232, 230, 0.55)'
  for (let i = 0; i < 26; i++) {
    const rx = (i * 19 + frame * 3) % w
    const ry = (i * 13 + frame * 5) % h
    ctx.fillRect(rx, ry, 1, 4)
  }
}

/**
 * 1. MAIN GAMEPLAY LIVE SCENE (160 x 84 logical pixels)
 */
export function drawLifeScene(ctx, state, frame) {
  const W = 160
  const H = 84
  const groundY = 64

  const {
    region = 'hk',
    age = 16,
    year = 1981,
    stats = [50, 45, 70, 65, 60],
    focus = { grind: 1, study: 1, save: 0, family: 0, rest: 1 },
    owned = false,
    particles = [],
  } = state

  const activity = getDominantFocus(focus)
  const mood = getMood(stats)
  const shock = isShockYear(region, year)
  const wearMask = isPandemicYear(region, year)
  const p = selectPalette(year, activity, mood, shock)
  const isNight = p === PALETTES.night

  // Sky + Skyline
  drawSky(ctx, W, groundY, p, frame, isNight)
  drawSkyline(ctx, W, groundY, region, year, p, frame)

  // Moving transit on background track
  const transitX = ((frame * 1.4) % (W + 50)) - 42
  drawTransit(ctx, region, year, transitX, groundY - 1, p)

  // Ground / Sidewalk
  rect(ctx, 0, groundY, W, H - groundY, p.ground)
  hline(ctx, 0, groundY, W, p.groundDark)
  for (let gx = 0; gx < W; gx += 16) {
    vline(ctx, gx, groundY + 1, 5, p.groundDark)
  }

  // Left-side home / shelter cue: owned warm home vs small rental / street lamp
  if (owned) {
    // Cozy warm home facade on left
    rect(ctx, 8, groundY - 24, 28, 24, '#f3efe3')
    rect(ctx, 6, groundY - 27, 32, 4, p.accent)
    rect(ctx, 13, groundY - 18, 8, 7, p.windowLit)
    vline(ctx, 17, groundY - 18, 7, '#7a634b')
    hline(ctx, 13, groundY - 15, 8, '#7a634b')
    rect(ctx, 25, groundY - 14, 7, 14, '#6d5746')
    px(ctx, 30, groundY - 8, CHAR_COLORS.gold)
    // Potted plant outside door
    rect(ctx, 37, groundY - 4, 4, 4, p.accent)
    rect(ctx, 37, groundY - 8, 4, 4, '#547861')
  } else {
    // Street lamp + modest bench / bus stop sign
    vline(ctx, 18, groundY - 26, 26, p.ink)
    hline(ctx, 18, groundY - 26, 7, p.ink)
    rect(ctx, 23, groundY - 25, 3, 2, p.windowLit)
    if (isNight || p === PALETTES.dusk) {
      rect(ctx, 20, groundY - 23, 9, 23, 'rgba(245, 204, 110, 0.12)')
    }
    // Bench
    hline(ctx, 26, groundY - 5, 16, '#7b6352')
    vline(ctx, 28, groundY - 5, 5, p.ink)
    vline(ctx, 40, groundY - 5, 5, p.ink)
  }

  // Right-side activity prop
  if (activity === 'study') {
    // Study desk with lamp & stacked books
    rect(ctx, 112, groundY - 10, 22, 2, '#7b6352')
    vline(ctx, 114, groundY - 8, 8, '#5a4638')
    vline(ctx, 131, groundY - 8, 8, '#5a4638')
    rect(ctx, 115, groundY - 14, 6, 4, '#354d3f')
    rect(ctx, 116, groundY - 16, 5, 2, p.accent)
    vline(ctx, 129, groundY - 16, 6, p.ink)
    rect(ctx, 126, groundY - 18, 5, 2, p.windowLit)
  } else if (activity === 'save') {
    // Growing stack of gold coins / savings jar
    const coins = Math.max(2, Math.min(8, Math.floor(stats[0] / 12)))
    for (let c = 0; c < coins; c++) {
      rect(ctx, 122, groundY - 2 - c * 2, 7, 2, c % 2 === 0 ? CHAR_COLORS.gold : '#c9973e')
    }
  } else if (activity === 'grind') {
    // Office / factory clock sign
    rect(ctx, 122, groundY - 18, 12, 12, '#f6f4ee')
    rect(ctx, 123, groundY - 17, 10, 10, '#293431')
    rect(ctx, 124, groundY - 16, 8, 8, '#f6f4ee')
    vline(ctx, 128, groundY - 15, 4, p.accent)
    hline(ctx, 128, groundY - 12, 3, p.ink)
    vline(ctx, 127, groundY - 6, 6, p.ink)
  } else if (activity === 'rest') {
    // Park tree swaying gently
    const sway = Math.floor(frame / 6) % 2
    rect(ctx, 127, groundY - 14, 3, 14, '#6b5344')
    rect(ctx, 121 + sway, groundY - 24, 15, 11, '#557560')
    rect(ctx, 123 + sway, groundY - 27, 11, 4, '#6f9179')
  }

  // Family companion when young child (with parent), focusing on family, or high bond
  const showFamily = age < 13 || focus.family > 0 || stats[4] >= 72
  if (showFamily) {
    const isParentForChild = age < 13
    const isElder = !isParentForChild && age >= 38
    drawPerson(ctx, 98, groundY + 7, {
      age: isParentForChild ? 30 + age : isElder ? 72 : 18,
      year,
      activity: isParentForChild ? 'family' : 'rest',
      mood: 'bright',
      frame: frame + 3,
      facing: -1,
      wearMask,
      isElderCompanion: isElder,
      isChildCompanion: !isParentForChild && !isElder && age >= 30,
    })
    // Small floating heart between them
    if (frame % 16 < 10) {
      drawIcon(ctx, 'heart', 85, groundY - 18 - (frame % 4))
    }
  }

  // Main protagonist in center-left
  const charX = showFamily ? 74 : 80
  drawPerson(ctx, charX, groundY + 7, {
    age,
    year,
    activity,
    mood,
    frame,
    facing: 1,
    wearMask,
  })

  // Weather overlay for shock years
  if (shock) {
    drawRain(ctx, W, H, frame)
  }

  // Floating stat-change particles
  particles.forEach(pt => {
    drawIcon(ctx, pt.icon, pt.x, pt.y)
  })
}

/**
 * 2. ONBOARDING DIORAMA (160 x 64)
 * Shows 1965 (left) <-> 2000 (right) across the chosen region
 */
export function drawOnboardingScene(ctx, { region = 'hk', birth = 2000 }, frame) {
  const W = 160
  const H = 64
  const groundY = 48
  const half = 80

  // Left half: 1965 generation (circa 1988, warm nostalgic day)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, half, H)
  ctx.clip()
  const pLeft = PALETTES.warmDay
  drawSky(ctx, W, groundY, pLeft, frame, false)
  drawSkyline(ctx, W, groundY, region, 1986, pLeft, frame)
  rect(ctx, 0, groundY, half, H - groundY, pLeft.ground)
  hline(ctx, 0, groundY, half, pLeft.groundDark)
  drawPerson(ctx, 42, groundY + 7, {
    age: 24,
    year: 1989,
    activity: 'grind',
    mood: birth === 1965 ? 'bright' : 'steady',
    frame,
    facing: 1,
  })
  ctx.restore()

  // Right half: 2000 generation (circa 2024, dusk/modern skyline)
  ctx.save()
  ctx.beginPath()
  ctx.rect(half, 0, half, H)
  ctx.clip()
  const pRight = PALETTES.dusk
  drawSky(ctx, W, groundY, pRight, frame + 10, false)
  drawSkyline(ctx, W, groundY, region, 2024, pRight, frame)
  rect(ctx, half, groundY, half, H - groundY, pRight.ground)
  hline(ctx, half, groundY, half, pRight.groundDark)
  drawPerson(ctx, 118, groundY + 7, {
    age: 24,
    year: 2024,
    activity: 'study',
    mood: birth === 2000 ? 'bright' : 'steady',
    frame: frame + 4,
    facing: -1,
  })
  ctx.restore()

  // Center generational bridge divider
  vline(ctx, half, 0, H, '#f6f4ee')
  // Highlight star above the generation the player selected to live
  const pulse = Math.floor(frame / 5) % 2
  const targetX = birth === 1965 ? 42 : 118
  drawIcon(ctx, 'star', targetX - 2, 16 + pulse)
}

/**
 * 3. LIVE-DRAWN EVENT / MODAL VIGNETTE (128 x 56)
 */
export function drawEventScene(ctx, eventType, context, frame) {
  const W = 128
  const H = 56
  const { region = 'hk', year = 2000, age = 24, birth = 1965, origin = null } = context || {}

  if (eventType === 'origin' && origin) {
    const econ = origin.economy || 'working'
    const struct = origin.structure || 'nuclear'
    const style = origin.parenting || 'authoritative'
    const belief = origin.belief || 'stability'

    // Room wall & floor palette by economic status
    const wall =
      econ === 'affluent' ? '#f3efe4' : econ === 'middle' ? '#ecebe2' : econ === 'working' ? '#e3e4dc' : '#d5d8d0'
    const floor =
      econ === 'affluent' ? '#a68567' : econ === 'middle' ? '#9c826b' : econ === 'working' ? '#8c8a7d' : '#7a7d75'

    rect(ctx, 0, 0, W, 43, wall)
    rect(ctx, 0, 43, W, 13, floor)
    hline(ctx, 0, 43, W, '#5a635d')

    // Window & room furnishings by economic status
    if (econ === 'affluent') {
      // Wide balcony window + warm pendant + bookshelf + plant
      rect(ctx, 10, 6, 42, 24, '#bfd0c7')
      rect(ctx, 14, 16, 8, 14, '#7c9487')
      rect(ctx, 25, 12, 10, 18, '#5f786b')
      rect(ctx, 38, 18, 9, 12, '#7c9487')
      vline(ctx, 31, 6, 24, '#f6f4ee')
      // Pendant lamp
      vline(ctx, 84, 0, 9, '#354d3f')
      rect(ctx, 78, 9, 12, 4, '#e6b85c')
      // Bookshelf on right
      rect(ctx, 102, 12, 18, 31, '#6d5341')
      rect(ctx, 104, 15, 14, 4, '#354d3f')
      rect(ctx, 104, 22, 14, 4, '#b65c4e')
      rect(ctx, 104, 29, 14, 4, '#718a7a')
    } else if (econ === 'middle') {
      // Neat window + framed picture + potted plant
      rect(ctx, 12, 8, 28, 20, '#c8d6ce')
      vline(ctx, 26, 8, 20, '#f6f4ee')
      hline(ctx, 12, 18, 28, '#f6f4ee')
      rect(ctx, 104, 34, 8, 9, '#b65c4e')
      rect(ctx, 102, 26, 12, 8, '#547861')
      rect(ctx, 56, 10, 16, 12, '#fffefa')
      rect(ctx, 58, 12, 12, 8, '#8fa193')
    } else if (econ === 'working') {
      // Modest window + wall calendar + simple shelf
      rect(ctx, 12, 9, 22, 18, '#c0cbc5')
      vline(ctx, 23, 9, 18, '#e8ece6')
      rect(ctx, 102, 12, 12, 14, '#fffefa')
      rect(ctx, 102, 12, 12, 4, '#b65c4e')
    } else {
      // Grassroots: small high window + hanging laundry line + bare bulb
      rect(ctx, 14, 7, 16, 12, '#aeb8b3')
      hline(ctx, 8, 16, 36, '#5a635d')
      rect(ctx, 16, 17, 6, 7, '#718a7a')
      rect(ctx, 26, 17, 6, 6, '#c98878')
      vline(ctx, 64, 0, 8, '#3a423e')
      rect(ctx, 63, 8, 3, 3, '#f5d47a')
    }

    // Belief / parenting cue: stacked books for academics/anxious, clock for busy/authoritarian
    if (belief === 'academics' || style === 'anxious') {
      rect(ctx, 8, 37, 12, 6, '#354d3f')
      rect(ctx, 9, 33, 10, 4, '#b65c4e')
      rect(ctx, 10, 29, 8, 4, '#718a7a')
    }
    if (style === 'busy' || style === 'authoritarian') {
      rect(ctx, 90, 9, 9, 9, '#fffefa')
      rect(ctx, 91, 10, 7, 7, '#293431')
      rect(ctx, 92, 11, 5, 5, '#fffefa')
      vline(ctx, 94, 12, 2, '#b65c4e')
      hline(ctx, 94, 14, 2, '#293431')
    }

    const parentMood = style === 'authoritative' ? 'bright' : style === 'busy' ? 'tired' : 'steady'
    const childMood = style === 'authoritative' ? 'bright' : style === 'authoritarian' || style === 'anxious' ? 'tired' : 'steady'
    const parentAct = style === 'busy' ? 'grind' : style === 'authoritative' ? 'family' : 'rest'

    // Draw family members based on structure (protagonist is born at age 0)
    if (struct === 'divorced') {
      // Single parent + newborn baby
      drawPerson(ctx, 50, 48, { age: 30, year, activity: parentAct, mood: parentMood, frame, facing: 1 })
      drawPerson(ctx, 72, 48, { age: 0, year, activity: 'rest', mood: childMood, frame: frame + 3, facing: -1 })
    } else if (struct === 'extended') {
      // Elder grandparent + two parents + newborn baby
      drawPerson(ctx, 30, 48, { age: 60, year, activity: 'rest', mood: 'bright', frame: frame + 2, facing: 1, isElderCompanion: true })
      drawPerson(ctx, 52, 48, { age: 30, year, activity: parentAct, mood: parentMood, frame, facing: 1 })
      drawPerson(ctx, 72, 48, { age: 0, year, activity: 'rest', mood: childMood, frame: frame + 4, facing: -1 })
      drawPerson(ctx, 92, 48, { age: 29, year, activity: 'family', mood: parentMood, frame: frame + 1, facing: -1 })
    } else {
      // Two-parent nuclear family + newborn baby
      drawPerson(ctx, 42, 48, { age: 30, year, activity: parentAct, mood: parentMood, frame, facing: 1 })
      drawPerson(ctx, 64, 48, { age: 0, year, activity: 'rest', mood: childMood, frame: frame + 3, facing: 1 })
      drawPerson(ctx, 86, 48, { age: 29, year, activity: 'family', mood: parentMood, frame: frame + 2, facing: -1 })
    }

    if (style === 'authoritative' && frame % 14 < 9) {
      drawIcon(ctx, 'heart', 61, 18 - (frame % 3))
    } else if ((style === 'authoritarian' || style === 'anxious') && frame % 14 < 8) {
      drawIcon(ctx, 'bolt', 62, 18 - (frame % 2))
    }
    return
  }

  if (eventType === 'exam') {
    const p = PALETTES.night
    rect(ctx, 0, 0, W, H, '#273632')
    // Window showing city night
    rect(ctx, 10, 6, 36, 26, p.skyTop)
    rect(ctx, 14, 16, 8, 16, p.midBuild)
    rect(ctx, 25, 12, 10, 20, p.nearBuild)
    px(ctx, 17, 20, p.windowLit)
    px(ctx, 28, 16, p.windowLit)
    px(ctx, 31, 22, p.windowLit)
    // Lamp glow cone
    rect(ctx, 56, 12, 54, 44, 'rgba(245, 204, 110, 0.14)')
    // Student seated behind desk
    drawPerson(ctx, 64, 48, { age, year, activity: 'study', mood: 'tired', frame, facing: 1 })
    // Desk & stacked textbooks in foreground
    rect(ctx, 0, 40, W, 16, '#5a4638')
    hline(ctx, 0, 40, W, '#7b6352')
    rect(ctx, 14, 32, 16, 4, '#354d3f')
    rect(ctx, 16, 28, 14, 4, '#b65c4e')
    rect(ctx, 18, 24, 12, 4, '#718a7a')
    // Exam paper & writing animation on desk
    rect(ctx, 52, 42, 24, 8, '#f6f4ee')
    const lineW = 4 + ((frame * 2) % 16)
    hline(ctx, 55, 44, Math.min(lineW, 18), '#354d3f')
    hline(ctx, 55, 47, Math.max(0, lineW - 8), '#78837c')
    // Desk lamp
    rect(ctx, 96, 36, 12, 4, '#354d3f')
    vline(ctx, 102, 18, 18, '#354d3f')
    rect(ctx, 92, 14, 14, 6, '#b65c4e')
    rect(ctx, 94, 20, 10, 2, p.windowLit)
    return
  }

  if (eventType === 'housing') {
    const p = PALETTES.dusk
    drawSky(ctx, W, 44, p, frame, false)
    // Dense apartment tower on left vs tiny house key on right
    rect(ctx, 10, 8, 34, 36, p.nearBuild)
    for (let wy = 11; wy < 40; wy += 4) {
      for (let wx = 13; wx < 41; wx += 4) {
        rect(ctx, wx, wy, 2, 2, ((wx + wy + Math.floor(frame / 10)) % 5 === 0) ? p.windowLit : p.windowDim)
      }
    }
    rect(ctx, 0, 44, W, 12, p.ground)
    // Character looking up at towering price/building
    drawPerson(ctx, 64, 49, { age, year, activity: 'save', mood: 'tired', frame, facing: -1 })
    // Floating pixel house + key bobbing gently
    const bob = Math.floor(frame / 4) % 2
    rect(ctx, 88, 18 + bob, 24, 16, '#f6f4ee')
    rect(ctx, 86, 15 + bob, 28, 4, p.accent)
    rect(ctx, 96, 23 + bob, 6, 6, p.windowLit)
    // Little gold key
    rect(ctx, 92, 38 - bob, 4, 4, CHAR_COLORS.gold)
    hline(ctx, 96, 40 - bob, 10, CHAR_COLORS.gold)
    vline(ctx, 103, 41 - bob, 2, CHAR_COLORS.gold)
    vline(ctx, 105, 41 - bob, 2, CHAR_COLORS.gold)
    return
  }

  if (eventType === 'care') {
    const p = PALETTES.overcast
    rect(ctx, 0, 0, W, H, '#e7ebe5')
    // Soft hospital/home window
    rect(ctx, 12, 8, 30, 26, '#c7d4cf')
    vline(ctx, 27, 8, 26, '#f6f4ee')
    hline(ctx, 12, 21, 30, '#f6f4ee')
    // Medical cross / warm lamp
    rect(ctx, 98, 12, 16, 16, '#fffefa')
    rect(ctx, 104, 14, 4, 12, '#b65c4e')
    rect(ctx, 100, 18, 12, 4, '#b65c4e')
    // Floor
    rect(ctx, 0, 44, W, 12, '#cfd5cc')
    // Protagonist beside elder
    const mask = isPandemicYear(region, year)
    drawPerson(ctx, 56, 48, { age, year, activity: 'family', mood: 'tired', frame, facing: 1, wearMask: mask })
    drawPerson(ctx, 76, 48, { age: 74, year, activity: 'rest', mood: 'steady', frame: frame + 4, facing: -1, wearMask: mask, isElderCompanion: true })
    if (frame % 12 < 7) drawIcon(ctx, 'heart', 64, 18 - (frame % 3))
    return
  }

  if (eventType === 'family') {
    rect(ctx, 0, 0, W, H, '#efeae0')
    // Warm hanging dining lamp
    vline(ctx, 64, 0, 12, '#354d3f')
    rect(ctx, 56, 12, 16, 4, '#b65c4e')
    rect(ctx, 50, 16, 28, 32, 'rgba(242, 211, 136, 0.22)')
    // Dining table with bowls & red envelope / allowance
    rect(ctx, 24, 38, 80, 5, '#8c684e')
    rect(ctx, 30, 43, 4, 13, '#6b4e3a')
    rect(ctx, 94, 43, 4, 13, '#6b4e3a')
    // Rice bowls + teapot
    rect(ctx, 44, 34, 8, 4, '#fffefa')
    rect(ctx, 76, 34, 8, 4, '#fffefa')
    rect(ctx, 60, 32, 8, 6, '#b65c4e') // red packet / allowance
    px(ctx, 63, 34, CHAR_COLORS.gold)
    // Two family figures around table
    drawPerson(ctx, 36, 48, { age, year, activity: 'family', mood: 'steady', frame, facing: 1 })
    drawPerson(ctx, 92, 48, { age: age < 35 ? 58 : 16, year, activity: 'rest', mood: 'bright', frame: frame + 3, facing: -1, isElderCompanion: age < 35, isChildCompanion: age >= 35 })
    return
  }

  if (eventType === 'remark') {
    // Generational misunderstanding: split screen with animated speech bubbles
    rect(ctx, 0, 0, 64, H, '#e8ede7')
    rect(ctx, 64, 0, 64, H, '#f0e6de')
    vline(ctx, 64, 0, H, '#b65c4e')
    rect(ctx, 0, 44, W, 12, '#cfd6ce')
    // Parent (left) & Child (right)
    drawPerson(ctx, 32, 49, { age: 56, year: 1995, activity: 'rest', mood: 'tired', frame, facing: 1 })
    drawPerson(ctx, 96, 49, { age: 25, year: 2024, activity: 'grind', mood: 'strained', frame: frame + 2, facing: -1 })
    // Animated speech bubble on the speaker's side
    const speakerX = birth === 1965 ? 74 : 18
    const bob = Math.floor(frame / 5) % 2
    rect(ctx, speakerX, 8 + bob, 34, 12, '#fffefa')
    rect(ctx, speakerX + 2, 11 + bob, 22, 2, '#9b695b')
    rect(ctx, speakerX + 2, 15 + bob, 16, 2, '#9b695b')
    rect(ctx, speakerX + 14, 20 + bob, 4, 3, '#fffefa')
    return
  }

  if (eventType === 'milestone') {
    // Same effort, different decade: side-by-side skylines & rising price/wage bars
    const p1 = PALETTES.warmDay
    const p2 = PALETTES.dusk
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, 64, H)
    ctx.clip()
    drawSky(ctx, W, 44, p1, frame, false)
    drawSkyline(ctx, W, 44, region, 1990, p1, frame)
    rect(ctx, 0, 44, 64, 12, p1.ground)
    drawPerson(ctx, 30, 49, { age, year: 1990, activity: 'grind', mood: 'steady', frame, facing: 1 })
    ctx.restore()

    ctx.save()
    ctx.beginPath()
    ctx.rect(64, 0, 64, H)
    ctx.clip()
    drawSky(ctx, W, 44, p2, frame + 6, false)
    drawSkyline(ctx, W, 44, region, 2024, p2, frame)
    rect(ctx, 64, 44, 64, 12, p2.ground)
    drawPerson(ctx, 98, 49, { age, year: 2024, activity: 'grind', mood: 'tired', frame: frame + 2, facing: -1 })
    ctx.restore()
    vline(ctx, 64, 0, H, '#f6f4ee')
    return
  }

  if (eventType === 'street') {
    const p = PALETTES.overcast
    drawSky(ctx, W, 44, p, frame, false)
    drawSkyline(ctx, W, 44, region, year, p, frame)
    rect(ctx, 0, 44, W, 12, '#6f746d')
    // Crowd silhouettes & umbrellas / placards
    const sway = Math.floor(frame / 4) % 2
    drawPerson(ctx, 26, 49, { age: 26, year, activity: 'rest', mood: 'tired', frame, facing: 1 })
    drawPerson(ctx, 56, 49, { age, year, activity: 'rest', mood: 'strained', frame: frame + 2, facing: 1 })
    drawPerson(ctx, 92, 49, { age: 30, year, activity: 'rest', mood: 'tired', frame: frame + 4, facing: -1 })
    // Yellow/sage umbrella in 2014/2019 or placard in 1989
    if (year >= 2014) {
      rect(ctx, 48, 22 + sway, 16, 4, '#e6c35c')
      rect(ctx, 51, 20 + sway, 10, 2, '#e6c35c')
      vline(ctx, 56, 26 + sway, 10, p.ink)
    } else {
      rect(ctx, 44, 16 + sway, 24, 9, '#f6f4ee')
      hline(ctx, 47, 19 + sway, 18, '#b65c4e')
      hline(ctx, 49, 22 + sway, 14, '#293431')
      vline(ctx, 56, 25 + sway, 12, '#6b5344')
    }
    drawRain(ctx, W, H, frame)
    return
  }

  if (eventType === 'emigrate') {
    const p = PALETTES.dusk
    drawSky(ctx, W, 44, p, frame, false)
    drawSkyline(ctx, W, 44, region, year, p, frame)
    rect(ctx, 0, 44, W, 12, p.ground)
    // Airplane gliding across dusk sky
    const pxPlane = ((frame * 2) % (W + 30)) - 18
    hline(ctx, pxPlane, 12, 12, '#fffefa')
    rect(ctx, pxPlane + 4, 10, 3, 5, '#d8dfd9')
    px(ctx, pxPlane, 11, '#b65c4e')
    // Protagonist with suitcases
    drawPerson(ctx, 56, 49, { age, year, activity: 'rest', mood: 'tired', frame, facing: 1 })
    rect(ctx, 68, 39, 9, 10, '#7b5a44')
    hline(ctx, 70, 37, 5, '#3b2b22')
    rect(ctx, 79, 42, 7, 7, '#354d3f')
    return
  }

  if (eventType === 'market') {
    rect(ctx, 0, 0, W, H, '#1e2a27')
    // Grid lines
    for (let gy = 10; gy < 46; gy += 9) hline(ctx, 8, gy, 112, '#2d3f3a')
    // Crashing red stock chart line
    const pts = [[10, 14], [26, 18], [42, 15], [58, 25], [74, 34], [90, 30], [106, 42], [116, 44]]
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i]
      const [x2, y2] = pts[i + 1]
      const steps = 12
      for (let s = 0; s <= steps; s++) {
        const cx = Math.round(x1 + ((x2 - x1) * s) / steps)
        const cy = Math.round(y1 + ((y2 - y1) * s) / steps)
        rect(ctx, cx, cy, 2, 2, i >= 2 ? '#cf6b58' : '#78917c')
      }
    }
    if (frame % 8 < 4) rect(ctx, 114, 42, 4, 4, '#f2d06b')
    drawPerson(ctx, 32, 51, { age, year, activity: 'grind', mood: 'strained', frame, facing: 1 })
    return
  }

  if (eventType === 'doomsday') {
    const p = PALETTES.dusk
    drawSky(ctx, W, 44, p, frame, false)
    drawSkyline(ctx, W, 44, region, year, p, frame)
    rect(ctx, 0, 44, W, 12, p.ground)
    // Dramatic comet streaking across sky
    const cx = 110 - ((frame * 2) % 90)
    const cy = 6 + Math.floor(((frame * 2) % 90) * 0.25)
    rect(ctx, cx, cy, 4, 4, '#fff4dc')
    rect(ctx, cx + 4, cy - 1, 5, 2, '#e69b6c')
    rect(ctx, cx + 9, cy - 2, 6, 1, '#b65c4e')
    drawPerson(ctx, 64, 49, { age, year, activity: 'rest', mood: 'bright', frame, facing: 1 })
    return
  }

  // Default: 'work' (late-night office / commute / factory gate)
  const p = year >= 2005 ? PALETTES.night : PALETTES.dusk
  drawSky(ctx, W, 44, p, frame, p === PALETTES.night)
  drawSkyline(ctx, W, 44, region, year, p, frame)
  rect(ctx, 0, 44, W, 12, p.ground)
  const tx = ((frame * 1.5) % (W + 40)) - 34
  drawTransit(ctx, region, year, tx, 43, p)
  drawPerson(ctx, 64, 49, { age, year, activity: 'grind', mood: 'tired', frame, facing: 1 })
}

/**
 * 4. END-OF-LIFE REPORT PORTRAIT (160 x 68)
 */
export function drawReportScene(ctx, run, frame) {
  const W = 160
  const H = 68
  const groundY = 52
  const p = PALETTES.dusk

  drawSky(ctx, W, groundY, p, frame, false)
  drawSkyline(ctx, W, groundY, run.region, run.birth + 65, p, frame)
  rect(ctx, 0, groundY, W, H - groundY, p.ground)
  hline(ctx, 0, groundY, W, p.groundDark)

  if (run.owned) {
    rect(ctx, 14, groundY - 22, 26, 22, '#f3efe3')
    rect(ctx, 12, groundY - 25, 30, 4, p.accent)
    rect(ctx, 19, groundY - 16, 7, 6, p.windowLit)
    rect(ctx, 29, groundY - 13, 6, 13, '#6d5746')
  }

  // Elder protagonist at age 65 looking back calmly
  drawPerson(ctx, 76, groundY + 7, {
    age: 65,
    year: run.birth + 65,
    activity: 'rest',
    mood: run.stats[3] >= 45 ? 'bright' : 'steady',
    frame,
    facing: 1,
  })

  // Family member beside them if they spent years caring or maintained bond
  if (run.careYears >= 5 || run.stats[4] >= 55) {
    drawPerson(ctx, 98, groundY + 7, {
      age: 34,
      year: run.birth + 65,
      activity: 'family',
      mood: 'bright',
      frame: frame + 4,
      facing: -1,
    })
    if (frame % 16 < 10) drawIcon(ctx, 'heart', 85, groundY - 18 - (frame % 3))
  }
}
