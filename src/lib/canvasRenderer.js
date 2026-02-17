function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function createScaler(template) {
  const sx = template.canvas.w / template.baseSize.w
  const sy = template.canvas.h / template.baseSize.h
  return {
    sx,
    sy,
    X: (x) => Math.round(x * sx),
    Y: (y) => Math.round(y * sy),
    W: (w) => Math.round(w * sx),
    H: (h) => Math.round(h * sy),
    R: (r) => Math.round(r * Math.min(sx, sy)),
  }
}

function drawCircle(ctx, x, y, r, lineWidth) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.lineWidth = lineWidth
  ctx.strokeStyle = "#e88ab6"
  ctx.stroke()
  ctx.restore()
}

function drawIconCover(ctx, img, box) {
  // 枠内にクリップして「はみ出し」を防ぐ
  ctx.save()
  ctx.beginPath()
  ctx.rect(box.x, box.y, box.w, box.h)
  ctx.clip()

  // cover描画
  const ratio = Math.max(box.w / img.width, box.h / img.height)
  const newW = img.width * ratio
  const newH = img.height * ratio
  const offsetX = (box.w - newW) / 2
  const offsetY = (box.h - newH) / 2
  ctx.drawImage(img, box.x + offsetX, box.y + offsetY, newW, newH)

  ctx.restore()
}

function drawText(ctx, text, cfg) {
  if (!cfg) return
  if (text === null || text === undefined) return
  const s = String(text)
  if (!s) return

  ctx.save()
  ctx.fillStyle = "#111"
  ctx.font = `${cfg.size}px sans-serif`
  ctx.textBaseline = "alphabetic"

  // maxW で収める（超えたら単純に縮小）
  let size = cfg.size
  if (cfg.maxW) {
    while (size > 10) {
      ctx.font = `${size}px sans-serif`
      const w = ctx.measureText(s).width
      if (w <= cfg.maxW) break
      size -= 1
    }
  }

  ctx.fillText(s, cfg.x, cfg.y)
  ctx.restore()
}

function drawMultiline(ctx, text, cfg) {
  if (!cfg) return
  if (!text) return
  const lines = String(text).split("\n").slice(0, cfg.maxLines || 5)

  ctx.save()
  ctx.fillStyle = "#111"
  ctx.font = `${cfg.size}px sans-serif`
  ctx.textBaseline = "alphabetic"

  lines.forEach((line, i) => {
    drawText(ctx, line, {
      ...cfg,
      y: cfg.y + i * (cfg.lineHeight || Math.round(cfg.size * 1.2)),
    })
  })

  ctx.restore()
}

function scaleTextCfg(cfg, scale) {
  if (!cfg) return null
  return {
    x: scale.X(cfg.x),
    y: scale.Y(cfg.y),
    maxW: cfg.maxW ? scale.W(cfg.maxW) : undefined,
    size: scale.R(cfg.size),
    lineHeight: cfg.lineHeight ? scale.R(cfg.lineHeight) : undefined,
    maxLines: cfg.maxLines,
  }
}

function drawBinaryMark(ctx, template, key, value, scale) {
  if (!value) return
  const pos = template.marks?.[key]?.[value]
  if (!pos) return
  drawCircle(
    ctx,
    scale.X(pos.x),
    scale.Y(pos.y),
    scale.R(template.circle?.r ?? 16),
    scale.R(template.circle?.lineWidth ?? 3)
  )
}

export async function renderCard(canvas, data, template) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  if (!template?.baseImage) return

  const scale = createScaler(template)

  canvas.width = template.canvas.w
  canvas.height = template.canvas.h

  const base = await loadImage(template.baseImage)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height)

  // icon
  if (data.iconImage) {
    const icon = await loadImage(data.iconImage)
    const box = {
      x: scale.X(template.icon.x),
      y: scale.Y(template.icon.y),
      w: scale.W(template.icon.w),
      h: scale.H(template.icon.h),
    }
    drawIconCover(ctx, icon, box)
  }

  // text
  drawText(ctx, data.name, scaleTextCfg(template.text.name, scale))
  drawText(ctx, data.age, scaleTextCfg(template.text.age, scale))
  drawText(ctx, data.uid, scaleTextCfg(template.text.uid, scale))
  drawText(ctx, data.level, scaleTextCfg(template.text.level, scale))
  drawText(ctx, data.time, scaleTextCfg(template.text.time, scale))
  drawText(ctx, data.otherLike, scaleTextCfg(template.text.otherLike, scale))
  drawText(ctx, data.vcNote, scaleTextCfg(template.text.vcNote, scale))
  drawMultiline(ctx, data.free, scaleTextCfg(template.text.free, scale))

  // marks
  drawBinaryMark(ctx, template, "tamego", data.tamego, scale)
  drawBinaryMark(ctx, template, "mugonFollow", data.mugonFollow, scale)
  drawBinaryMark(ctx, template, "friendRequest", data.friendRequest, scale)
  drawBinaryMark(ctx, template, "vc", data.vc, scale)
  drawBinaryMark(ctx, template, "chat", data.chat, scale)

  // likes
  for (const like of data.likes || []) {
    const pos = template.likes?.[like]
    if (!pos) continue
    drawCircle(
      ctx,
      scale.X(pos.x),
      scale.Y(pos.y),
      scale.R(template.circle?.r ?? 16),
      scale.R(template.circle?.lineWidth ?? 3)
    )
  }

  // gender（♂/♀）
  if (data.gender && template.gender?.[data.gender]) {
    const g = template.gender[data.gender]
    drawCircle(
      ctx,
      scale.X(g.x),
      scale.Y(g.y),
      scale.R(template.circle?.r ?? 16),
      scale.R(template.circle?.lineWidth ?? 3)
    )
  }
}

export function downloadPng(canvas) {
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "heartopia-card.png"
    a.click()
    URL.revokeObjectURL(url)
  }, "image/png")
}
