// src/lib/templateConfig.js

export const LIKE_OPTIONS = [
  "撮影",
  "建築",
  "絵本",
  "ファッション",
  "収集",
  "釣り",
  "フレンド交流",
  "ペット",
]

export const PINK_TEMPLATE = {
  baseSize: { w: 1427, h: 1588 },
  canvas: { w: 1427, h: 1588 },
  baseImage: "/templates/pink.png",

  circle: { r: 16, lineWidth: 3 },

  icon: { x: 47, y: 278, w: 417, h: 431 },

  text: {
    name: { x: 665, y: 327, maxW: 330, size: 39 },
    age: { x: 1190, y: 321, maxW: 270, size: 39 },
    uid: { x: 683, y: 468, maxW: 400, size: 35 },
    level: { x: 1234, y: 459, maxW: 300, size: 35 },
    time: { x: 674, y: 613, maxW: 550, size: 33 },
    vcNote: { x: 285, y: 933, maxW: 145, size: 27 },
    otherLike: { x: 263, y: 1115, maxW: 269, size: 29 },
    free: { x: 202, y: 1236, maxW: 1117, size: 31, lineHeight: 41, maxLines: 5 },
  },

  marks: {
    tamego: { ok: { x: 260, y: 805 }, ng: { x: 365, y: 802 } },
    mugonFollow: { ok: { x: 714, y: 810 }, ng: { x: 821, y: 805 } },
    friendRequest: { ok: { x: 1189, y: 805 }, ng: { x: 1300, y: 810 } },
    vc: { ok: { x: 412, y: 799 }, ng: { x: 500, y: 929 } },
    chat: { ok: { x: 780, y: 929 }, ng: { x: 891, y: 929 } },
  },

  likes: {
    撮影: { x: 231, y: 1050 },
    建築: { x: 339, y: 1043 },
    絵本: { x: 444, y: 1050 },
    ファッション: { x: 558, y: 1046 },
    収集: { x: 694, y: 1050 },
    釣り: { x: 796, y: 1050 },
    フレンド交流: { x: 955, y: 1046 },
    ペット: { x: 1097, y: 1046 },
  },

  gender: {
    male: { x: 880, y: 310 },
    female: { x: 944, y: 305 },
  },
}
