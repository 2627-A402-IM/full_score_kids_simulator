// Editorial pixel-art color palettes harmonized with Between Generations (#f6f4ee, #354d3f, #b65c4e)

export const PALETTES = {
  warmDay: {
    skyTop: '#dfe7df',
    skyMid: '#ecebe2',
    skyBot: '#f5efe2',
    sun: '#e8c488',
    cloud: '#fffefa',
    farBuild: '#bcc7bd',
    midBuild: '#8fa193',
    nearBuild: '#5c7263',
    windowLit: '#f2d388',
    windowDim: '#475a4e',
    ground: '#d9d6ca',
    groundDark: '#b8b6a8',
    accent: '#b65c4e',
    accentLight: '#d98a76',
    teal: '#354d3f',
    ink: '#25312d',
    paper: '#f6f4ee',
  },
  dusk: {
    skyTop: '#566967',
    skyMid: '#99897a',
    skyBot: '#dfb592',
    sun: '#e69b6c',
    cloud: '#e5cab5',
    farBuild: '#6a7973',
    midBuild: '#495b54',
    nearBuild: '#31423b',
    windowLit: '#f6d17a',
    windowDim: '#24312c',
    ground: '#8f8c7f',
    groundDark: '#69685d',
    accent: '#c86855',
    accentLight: '#e39982',
    teal: '#2a3e35',
    ink: '#1d2824',
    paper: '#f6f4ee',
  },
  overcast: {
    skyTop: '#96a39e',
    skyMid: '#b9c2bc',
    skyBot: '#d6dbd4',
    sun: '#d8ded7',
    cloud: '#e3e7e2',
    farBuild: '#8c9993',
    midBuild: '#687872',
    nearBuild: '#465650',
    windowLit: '#e6ca85',
    windowDim: '#34413c',
    ground: '#a7aba2',
    groundDark: '#82877e',
    accent: '#b65c4e',
    accentLight: '#cf8273',
    teal: '#354d3f',
    ink: '#202b27',
    paper: '#f6f4ee',
  },
  night: {
    skyTop: '#1e2c2a',
    skyMid: '#2b3e3a',
    skyBot: '#3d524c',
    sun: '#efe6c8',
    cloud: '#384c47',
    farBuild: '#2f423d',
    midBuild: '#243530',
    nearBuild: '#1a2723',
    windowLit: '#f5cc6e',
    windowDim: '#14201c',
    ground: '#3c4944',
    groundDark: '#27322e',
    accent: '#cf6b58',
    accentLight: '#e89b86',
    teal: '#354d3f',
    ink: '#131b18',
    paper: '#f6f4ee',
  },
}

export const CHAR_COLORS = {
  skin: '#f0cbb0',
  skinShade: '#d8ab8c',
  hairYoung: '#2a2e2c',
  hairMid: '#3c403e',
  hairGray: '#7d8380',
  hairSilver: '#c7ccc8',
  shirt80s: '#e8e4d5',
  vest80s: '#5c7566',
  jacket90s: '#6a7c87',
  hoodie20s: '#4e6b5c',
  blazer: '#3b4a46',
  cardigan: '#9e6c5b',
  pantsDark: '#2d3a36',
  pantsMid: '#4c5b56',
  shoe: '#222a27',
  mask: '#eef4f2',
  blush: '#d68d80',
  sweat: '#8bb8c7',
  gold: '#e6b85c',
  heart: '#c45b4d',
}

export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h))
}

export function px(ctx, x, y, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1)
}

export function hline(ctx, x, y, len, color) {
  rect(ctx, x, y, len, 1, color)
}

export function vline(ctx, x, y, len, color) {
  rect(ctx, x, y, 1, len, color)
}

export function drawBitmap(ctx, x, y, rows, colorMap) {
  const ox = Math.floor(x)
  const oy = Math.floor(y)
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r]
    for (let c = 0; c < row.length; c++) {
      const ch = row[c]
      if (ch === '.' || ch === ' ') continue
      const col = colorMap[ch]
      if (col) {
        ctx.fillStyle = col
        ctx.fillRect(ox + c, oy + r, 1, 1)
      }
    }
  }
}
