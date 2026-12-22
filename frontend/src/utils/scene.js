// 田野场景的配色与图形。天空由采集时间和光照决定。
export function svgUri(svg) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const PHASES = {
  night:    { sky: ['#0A1828', '#15344A', '#2F5F62'], far: '#1D4048', mid: '#18363A', rowA: '#1F4E3C', rowB: '#17402F', orb: '#F3EFD8', glow: 'rgba(243,239,216,0.16)' },
  dawn:     { sky: ['#35557D', '#B07A83', '#F6C58F'], far: '#8B7C86', mid: '#56725F', rowA: '#5F8E57', rowB: '#4C7A4C', orb: '#FFE3B0', glow: 'rgba(255,214,150,0.35)' },
  day:      { sky: ['#1F6485', '#5AA3B5', '#D3E7D2'], far: '#7DB19F', mid: '#4B8F70', rowA: '#64A657', rowB: '#4F8E4A', orb: '#FFF3C4', glow: 'rgba(255,240,180,0.40)' },
  overcast: { sky: ['#445963', '#7C9298', '#C3CEC8'], far: '#8CA39B', mid: '#5E8472', rowA: '#5D8E5A', rowB: '#4C7A4E', orb: '#E9ECE4', glow: 'rgba(233,236,228,0.22)' },
  dusk:     { sky: ['#262C55', '#8C4F70', '#F09E63'], far: '#5C4566', mid: '#3A4850', rowA: '#416B4A', rowB: '#345A3F', orb: '#FFC98A', glow: 'rgba(255,170,100,0.38)' },
}

const OVERCAST_LUX = 8000

export function scenePhase(hour, lux) {
  if (hour < 5 || hour >= 19.5) return 'night'
  if (hour < 7) return 'dawn'
  if (hour >= 17) return 'dusk'
  return lux != null && lux < OVERCAST_LUX ? 'overcast' : 'day'
}

/** 日月位置：白天随时间从左到右划过，夜里月亮同理。返回百分比坐标。 */
function orbPosition(hour) {
  const isDay = hour >= 5 && hour < 19.5
  const t = isDay ? (hour - 5) / 14.5 : ((hour - 19.5 + 24) % 24) / 9.5
  return { left: 60 + t * 28, top: 62 - Math.sin(t * Math.PI) * 20 }
}

// 透视田垄：所有垄沟汇聚到地平线上方的同一点。
// 画布比手机宽得多，用 slice 裁切：手机看到中间一段，电脑看到整片田，都不会拉伸变形。
const GROUND_W = 3200
const VANISH_X = 1720

function ridge(base, waves) {
  let d = ''
  for (let x = 0; x <= GROUND_W; x += 20) {
    const y = waves.reduce((sum, [amp, len, phase]) => sum + amp * Math.sin((x / len) * Math.PI * 2 + phase), base)
    d += `L${x} ${y.toFixed(1)}`
  }
  return `M0 320${d}L${GROUND_W} 320Z`
}

function ground(p) {
  let rows = ''
  for (let i = -115; i <= 100; i++) {
    const at = (n, gap) => (VANISH_X + n * gap).toFixed(0)
    rows += `M${at(i, 15)} 96H${at(i + 0.55, 15)}L${at(i + 0.55, 124)} 320H${at(i, 124)}Z`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GROUND_W} 320" preserveAspectRatio="xMidYMin slice">
    <path d="${ridge(50, [[13, 430, 1], [9, 760, 2.4]])}" fill="${p.far}"/>
    <path d="${ridge(82, [[7, 620, 0.4], [5, 340, 2]])}" fill="${p.mid}"/>
    <clipPath id="g"><path d="${ridge(102, [[4, 900, 0]])}"/></clipPath>
    <g clip-path="url(#g)"><rect width="${GROUND_W}" height="320" fill="${p.rowB}"/><path d="${rows}" fill="${p.rowA}"/></g>
  </svg>`
}

function stars() {
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dots = Array.from({ length: 170 }, () => {
    const x = rand() * 1500, y = Math.pow(rand(), 1.4) * 420, r = 0.7 + rand() * 1.5, o = 0.35 + rand() * 0.6
    if (x < 500 && y > 24 && y < 260) return ''      // 左上是标题，避开文字
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" opacity="${o.toFixed(2)}"/>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 420" preserveAspectRatio="xMinYMin slice"><g fill="#FFFFFF">${dots.join('')}</g></svg>`
}

export function buildScene(hour, lux) {
  const phase = scenePhase(hour, lux)
  const p = PHASES[phase]
  const orb = orbPosition(hour)
  return {
    phase,
    sky: `linear-gradient(180deg, ${p.sky[0]} 0%, ${p.sky[1]} 48%, ${p.sky[2]} 100%)`,
    ground: svgUri(ground(p)),
    stars: phase === 'night' ? svgUri(stars()) : '',
    orb: { left: orb.left + '%', top: orb.top + '%', background: p.orb, color: p.glow },
    lamp: phase === 'night' || phase === 'dusk',
  }
}

export const CLOUD = svgUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -16 200 80"><path d="M30 62a22 22 0 0 1 2-44 34 34 0 0 1 62-8 26 26 0 0 1 42 12 21 21 0 0 1 30 40Z" fill="#FFFFFF"/></svg>')

// 巡检小车（朝右）：云台相机、环境传感器百叶箱、太阳能板、天线
const ROVER_BODY = `
  <path d="M52 62V16" stroke="#2A3B35" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="13" r="5" fill="#F0B94A"/>
  <path d="M66 53l62-9 5 7-62 10z" fill="#23506E"/><path d="M82 51l3 8M98 48.500l3 8M114 46l3 8" stroke="#6FA6C6" stroke-width="1.500"/>
  <path d="M98 58v10" stroke="#2A3B35" stroke-width="4"/>
  <path d="M171 64V34" stroke="#2A3B35" stroke-width="7" stroke-linecap="round"/>
  <rect x="146" y="12" width="54" height="26" rx="9" fill="#22332D"/><circle cx="187" cy="25" r="8" fill="#0D1713"/><circle cx="187" cy="25" r="4.500" fill="#69D2E7"/><rect x="153" y="19" width="17" height="4" rx="2" fill="#F0B94A"/>
  <g fill="#FFFFFF"><rect x="138" y="42" width="20" height="4.500" rx="2.200"/><rect x="136" y="48.500" width="24" height="4.500" rx="2.200"/><rect x="138" y="55" width="20" height="4.500" rx="2.200"/></g><path d="M148 40v26" stroke="#C7CFC6" stroke-width="3"/>
  <rect x="30" y="64" width="174" height="38" rx="13" fill="#F4F1E4"/><path d="M30 86h174v3a13 13 0 0 1-13 13H43a13 13 0 0 1-13-13z" fill="#F0B94A"/>
  <rect x="48" y="73" width="34" height="5" rx="2.500" fill="#C9C7B8"/><rect x="88" y="73" width="16" height="5" rx="2.500" fill="#C9C7B8"/>
  <circle cx="196" cy="79" r="5.500" fill="#FFF6CF" stroke="#C9C7B8" stroke-width="2"/>
  <path d="M66 102l8 12M168 102l-8 12" stroke="#22332D" stroke-width="8" stroke-linecap="round"/>
`

export const ROVER = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 142">${ROVER_BODY}</svg>`)

const WHEEL_BODY = `
  <circle cx="30" cy="30" r="25" fill="#1B2723"/><circle cx="30" cy="30" r="27" fill="none" stroke="#1B2723" stroke-width="5" stroke-dasharray="6.500 4.100"/>
  <circle cx="30" cy="30" r="14" fill="#8D9A93"/><path d="M30 18v24M18 30h24M21.500 21.500l17 17M38.500 21.500l-17 17" stroke="#4E5D56" stroke-width="3"/><circle cx="30" cy="30" r="5" fill="#F4F1E4"/>
`

export const WHEEL = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">${WHEEL_BODY}</svg>`)

// 整车图标，用在电脑端侧栏
export const ROVER_ICON = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 0 200 146">${ROVER_BODY}<g transform="translate(46 88) scale(0.93)">${WHEEL_BODY}</g><g transform="translate(134 88) scale(0.93)">${WHEEL_BODY}</g></svg>`)

export function wave(color) {
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 24" preserveAspectRatio="none"><path d="M0 12Q50 -4 100 12T200 12T300 12T400 12V24H0Z" fill="${color}"/></svg>`)
}
