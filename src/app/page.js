"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { PINK_TEMPLATE, LIKE_OPTIONS } from "@/lib/templateConfig"
import { defaultData } from "@/lib/defaultData"
import { renderCard, downloadPng } from "@/lib/canvasRenderer"

const LS_DRAFT = "heartopia_draft_v1"
const LS_TEMPLATE = "heartopia_template_pink"

export default function Page() {
  const canvasRef = useRef(null)

  const [data, setData] = useState(defaultData)
  const [template, setTemplate] = useState(PINK_TEMPLATE)

  // ====== 調整モード（開発用） ======
  const [calibOn, setCalibOn] = useState(false)
  const [calibKey, setCalibKey] = useState("text.name")
  const [lastClick, setLastClick] = useState(null)

  const isDev = process.env.NODE_ENV !== "production"

  // 初回：draft復元 + template復元
  useEffect(() => {
    const saved = localStorage.getItem(LS_DRAFT)
    if (saved) {
      try {
        setData((d) => ({ ...d, ...JSON.parse(saved) }))
      } catch {}
    }

    const savedT = localStorage.getItem(LS_TEMPLATE)
    if (savedT) {
      try {
        setTemplate(JSON.parse(savedT))
      } catch {}
    }
  }, [])

  // 変更：保存 + 再描画
  useEffect(() => {
    localStorage.setItem(LS_DRAFT, JSON.stringify(data))
    if (canvasRef.current) {
      renderCard(canvasRef.current, data, template).catch((e) => console.error(e))
    }
  }, [data, template])

  // 画像アップロード
  function onPickImage(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setData((d) => ({ ...d, iconImage: reader.result }))
    reader.readAsDataURL(file)
  }

  function setField(key, value) {
    setData((d) => ({ ...d, [key]: value }))
  }

  function toggleLike(label) {
    setData((d) => {
      const has = d.likes.includes(label)
      return { ...d, likes: has ? d.likes.filter((x) => x !== label) : [...d.likes, label] }
    })
  }

  // ====== クリックで座標調整 ======
  function onCanvasClick(e) {
    if (!calibOn) return
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const xCanvas = ((e.clientX - rect.left) / rect.width) * canvas.width
    const yCanvas = ((e.clientY - rect.top) / rect.height) * canvas.height

    // canvas座標 -> base座標（template.baseSize基準）へ戻す
    const sx = template.canvas.w / template.baseSize.w
    const sy = template.canvas.h / template.baseSize.h
    const xBase = Math.round(xCanvas / sx)
    const yBase = Math.round(yCanvas / sy)

    setLastClick({ xBase, yBase })

    setTemplate((t) => {
      const next = structuredClone(t)

      if (calibKey.startsWith("text.")) {
        const obj = getByPath(next, calibKey) // ex: next.text.name
        if (obj && typeof obj === "object") {
          obj.x = xBase
          obj.y = yBase
        }
      } else {
        // marks.*.* / likes.* / gender.* は {x,y}
        applyPath(next, calibKey, { x: xBase, y: yBase })
      }

      localStorage.setItem(LS_TEMPLATE, JSON.stringify(next))
      return next
    })
  }

  function copyTemplateToClipboard() {
    navigator.clipboard.writeText(JSON.stringify(template, null, 2))
  }

  function resetTemplateToDefault() {
    localStorage.removeItem(LS_TEMPLATE)
    setTemplate(PINK_TEMPLATE)
  }

  function resetDraft() {
    localStorage.removeItem(LS_DRAFT)
    setData(defaultData)
  }

  const calibOptions = useMemo(() => {
    // text.*
    const textKeys = Object.keys(template.text || {}).map((k) => `text.${k}`)

    // marks.*
    const markKeys = []
    for (const k of Object.keys(template.marks || {})) {
      markKeys.push(`marks.${k}.ok`)
      markKeys.push(`marks.${k}.ng`)
    }

    // likes.*
    const likeKeys = Object.keys(template.likes || {}).map((k) => `likes.${k}`)

    // gender.*
    const genderKeys = ["gender.male", "gender.female"]

    return [
      { label: "— text —", value: "" },
      ...textKeys.map((v) => ({ label: v, value: v })),
      { label: "— marks —", value: "" },
      ...markKeys.map((v) => ({ label: v, value: v })),
      { label: "— likes —", value: "" },
      ...likeKeys.map((v) => ({ label: v, value: v })),
      { label: "— gender —", value: "" },
      ...genderKeys.map((v) => ({ label: v, value: v })),
    ].filter((o) => o.value !== "" || o.label.startsWith("—"))
  }, [template])

  return (
    <div style={{ padding: 16, maxWidth: 1100, margin: "0 auto" }}>
      <h1>ハートピア 自己紹介カードメーカー（ピンク）</h1>

      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
        {/* フォーム */}
        <div style={{ border: "1px solid #ddd", padding: 12, borderRadius: 8 }}>
          <h2>入力</h2>

          <div>
            <label>アイコン画像：</label>
            <br />
            <input type="file" accept="image/*" onChange={onPickImage} />
          </div>

          <hr />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label>NAME</label>
              <br />
              <input value={data.name} onChange={(e) => setField("name", e.target.value)} />
            </div>

            <div>
              <label>AGE</label>
              <br />
              <input value={data.age} onChange={(e) => setField("age", e.target.value)} />
            </div>

            <div>
              <label>UID</label>
              <br />
              <input value={data.uid} onChange={(e) => setField("uid", e.target.value)} />
            </div>

            <div>
              <label>開拓者レベル</label>
              <br />
              <input value={data.level} onChange={(e) => setField("level", e.target.value)} />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label>TIME</label>
            <br />
            <input style={{ width: "100%" }} value={data.time} onChange={(e) => setField("time", e.target.value)} />
          </div>

          <hr />

          {/* 性別 */}
          <div style={{ margin: "6px 0" }}>
            <span style={{ display: "inline-block", width: 110 }}>性別</span>
            <label style={{ marginRight: 10 }}>
              <input type="radio" checked={data.gender === "male"} onChange={() => setField("gender", "male")} />
              ♂
            </label>
            <label style={{ marginRight: 10 }}>
              <input type="radio" checked={data.gender === "female"} onChange={() => setField("gender", "female")} />
              ♀
            </label>
            <button style={{ marginLeft: 8 }} onClick={() => setField("gender", null)}>
              クリア
            </button>
          </div>

          <BinaryRadio title="タメ語" value={data.tamego} onChange={(v) => setField("tamego", v)} />
          <BinaryRadio title="無言フォロー" value={data.mugonFollow} onChange={(v) => setField("mugonFollow", v)} />
          <BinaryRadio title="フレンド申請" value={data.friendRequest} onChange={(v) => setField("friendRequest", v)} />
          <BinaryRadio title="VC" value={data.vc} onChange={(v) => setField("vc", v)} />
          <div style={{ margin: "6px 0 12px" }}>
            <label>VC補足（OK( )の中）：</label>
            <br />
            <input value={data.vcNote} onChange={(e) => setField("vcNote", e.target.value)} />
          </div>
          <BinaryRadio title="CHAT" value={data.chat} onChange={(v) => setField("chat", v)} />

          <hr />

          <div>
            <div>LIKE（複数選択）</div>
            {LIKE_OPTIONS.map((label) => (
              <label key={label} style={{ display: "inline-block", marginRight: 12, marginTop: 6 }}>
                <input type="checkbox" checked={data.likes.includes(label)} onChange={() => toggleLike(label)} />
                {label}
              </label>
            ))}
          </div>

          <div style={{ marginTop: 12 }}>
            <label>その他（LIKEのその他欄）</label>
            <br />
            <input value={data.otherLike} onChange={(e) => setField("otherLike", e.target.value)} />
          </div>

          <div style={{ marginTop: 12 }}>
            <label>FREE（最大5行）</label>
            <br />
            <textarea rows={5} style={{ width: "100%" }} value={data.free} onChange={(e) => setField("free", e.target.value)} />
          </div>

          <button style={{ marginTop: 12, padding: "8px 12px" }} onClick={() => canvasRef.current && downloadPng(canvasRef.current)}>
            PNGで保存
          </button>

          {/* 調整モード */}
          {isDev && (
            <>
              <hr />
              <h3>座標調整（開発用）</h3>

              <label>
                <input type="checkbox" checked={calibOn} onChange={(e) => setCalibOn(e.target.checked)} />
                調整モードON（プレビューをクリックして位置決め）
              </label>

              <div style={{ marginTop: 8 }}>
                <select value={calibKey} onChange={(e) => setCalibKey(e.target.value)}>
                  {calibOptions.map((o) =>
                    o.value === "" ? (
                      <option key={o.label} disabled>
                        {o.label}
                      </option>
                    ) : (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button onClick={copyTemplateToClipboard}>現在のtemplateConfigをコピー</button>
                <button onClick={resetTemplateToDefault}>テンプレ座標をリセット</button>
                <button onClick={resetDraft}>入力をリセット</button>
              </div>

              {lastClick && (
                <div style={{ marginTop: 8, fontSize: 12, color: "#444" }}>
                  last click (base coords): x={lastClick.xBase}, y={lastClick.yBase}
                </div>
              )}

              <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>
                ※ クリックで指定位置に丸が来るまで調整 → コピーしたJSONを templateConfig.js の PINK_TEMPLATE に貼れば確定
              </div>
            </>
          )}
        </div>

        {/* プレビュー */}
        <div style={{ border: "1px solid #ddd", padding: 12, borderRadius: 8 }}>
          <h2>プレビュー</h2>
          <div style={{ width: "100%", overflowX: "auto" }}>
            <canvas ref={canvasRef} onClick={onCanvasClick} style={{ width: "100%", maxWidth: 650, cursor: calibOn ? "crosshair" : "default" }} />
          </div>
          <div style={{ color: "#666", fontSize: 12, marginTop: 8 }}>※ 表示は縮小。保存されるPNGは高解像度。</div>
        </div>
      </div>
    </div>
  )
}

function BinaryRadio({ title, value, onChange }) {
  return (
    <div style={{ margin: "6px 0" }}>
      <span style={{ display: "inline-block", width: 110 }}>{title}</span>
      <label style={{ marginRight: 10 }}>
        <input type="radio" checked={value === "ok"} onChange={() => onChange("ok")} />
        OK
      </label>
      <label style={{ marginRight: 10 }}>
        <input type="radio" checked={value === "ng"} onChange={() => onChange("ng")} />
        NG
      </label>
      <button style={{ marginLeft: 8 }} onClick={() => onChange(null)}>
        クリア
      </button>
    </div>
  )
}

// ===== helpers =====
function getByPath(obj, path) {
  const parts = path.split(".")
  let cur = obj
  for (const p of parts) {
    if (!cur) return undefined
    cur = cur[p]
  }
  return cur
}

function applyPath(obj, path, value) {
  const parts = path.split(".")
  let cur = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i]
    if (!cur[key] || typeof cur[key] !== "object") cur[key] = {}
    cur = cur[key]
  }
  cur[parts[parts.length - 1]] = value
}
