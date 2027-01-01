import {
  CanvasTexture, CatmullRomCurve3, DirectionalLight, DoubleSide, EquirectangularReflectionMapping, Group, LatheGeometry,
  Mesh, MeshStandardMaterial, NoToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene,
  ShadowMaterial, SRGBColorSpace, TubeGeometry, Vector2, Vector3, VSMShadowMap, WebGLRenderer,
} from 'three'
import { monogramPoints } from './monogram'

const TUBE = 9

/**
 * Estudio fotográfico pintado en proyección equirectangular. Con cromo, lo que se ve
 * ES el entorno: cielo blanco, horizonte oscuro, tiras de luz y un solo reflejo azul.
 * u = 0.75 es la cámara, 0.5 la derecha, 1 la izquierda y 0.25 el fondo.
 */
function studio() {
  const W = 2048
  const H = 1024
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const fill = (stops: [number, string][], x: number, y: number, w: number, h: number, vertical: boolean) => {
    const grad = vertical ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0)
    stops.forEach(([o, col]) => grad.addColorStop(o, col))
    g.fillStyle = grad
    g.fillRect(x, y, w, h)
  }
  fill([[0, '#ffffff'], [0.2, '#ffffff'], [0.36, '#d3d5da'], [0.455, '#83868e'], [0.492, '#1b1c20'], [0.53, '#08090b'], [0.575, '#2c2d32'], [0.68, '#8d9097'], [0.82, '#e9e9e8'], [1, '#ffffff']], 0, 0, W, H, true)
  // El fondo, que define los cantos, baja a gris medio para despegar la pieza del papel.
  fill([[0, 'rgba(58,60,66,0)'], [0.3, 'rgba(58,60,66,.72)'], [0.7, 'rgba(58,60,66,.72)'], [1, 'rgba(58,60,66,0)']], W * 0.02, 0, W * 0.46, H, false)
  const strip = (u: number, w: number, y0: number, y1: number, rgb: string, k: number, soft = 0.28) =>
    fill([[0, `rgba(${rgb},0)`], [soft, `rgba(${rgb},${k})`], [1 - soft * 0.25, `rgba(${rgb},${k})`], [1, `rgba(${rgb},0)`]], (u - w / 2) * W, y0 * H, w * W, (y1 - y0) * H, false)
  strip(0.7, 0.09, 0, 1, '10,11,13', 0.9, 0.5) // banderas negras
  strip(0.845, 0.05, 0, 1, '6,7,9', 0.95, 0.4)
  strip(0.56, 0.07, 0, 1, '12,13,15', 0.85, 0.6)
  strip(0.9, 0.07, 0.04, 0.93, '255,255,255', 1, 0.12) // tiras de luz
  strip(0.79, 0.022, 0.06, 0.9, '255,255,255', 1, 0.2)
  strip(0.625, 0.05, 0.1, 0.86, '255,255,255', 0.95, 0.35)
  strip(0.525, 0.03, 0.52, 0.8, '36,75,255', 1, 0.3)
  strip(0.965, 0.018, 0.5, 0.86, '36,75,255', 0.9, 0.3)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.mapping = EquirectangularReflectionMapping
  return t
}

export interface ChromeHandle {
  /** x/y del puntero en -1..1, progreso de scroll 0..1 */
  render: (t: number, px: number, py: number, scroll: number) => void
  resize: () => void
  dispose: () => void
}

export function createChrome(canvas: HTMLCanvasElement, maxDpr: number): ChromeHandle {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: import.meta.env.DEV })
  renderer.toneMapping = NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = VSMShadowMap

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const painted = studio()
  const env = pmrem.fromEquirectangular(painted)
  painted.dispose()
  scene.environment = env.texture
  pmrem.dispose()

  const camera = new PerspectiveCamera(24, 1, 10, 1000)
  

  const chrome = new MeshStandardMaterial({ color: '#f4f5f7', metalness: 1, roughness: 0.03, envMapIntensity: 1.12 })
  const enamel = new MeshStandardMaterial({ color: '#244bff', metalness: 0, roughness: 0.35 })

  // La D pasa por delante del gancho de la J: la barra avanza en z a lo largo del recorrido.
  const flat = monogramPoints()
  const pts = flat.map(([x, y], i) => {
    const t = Math.min(1, Math.max(0, (i / flat.length - 0.3) / 0.6))
    return new Vector3(x, y, (t * t * (3 - 2 * t) - 0.5) * TUBE * 2.06)
  })
  const curve = new CatmullRomCurve3(pts)
  const piece = new Group()
  const tube = new Mesh(new TubeGeometry(curve, 420, TUBE, 56), chrome)
  piece.add(tube)

  const rim = [[TUBE, 0], [TUBE, 1.1], [TUBE - 0.35, 1.7], [TUBE - 1, 2], [TUBE - 1.7, 2]].map(([r, y]) => new Vector2(r, y))
  const face = [[TUBE - 1.7, 2], [TUBE - 1.9, 1.5], [0.001, 1.5]].map(([r, y]) => new Vector2(r, y))
  for (const [u, dir] of [[0, -1], [1, 1]] as const) {
    const cap = new Group()
    chrome.side = DoubleSide
    enamel.side = DoubleSide
    cap.add(new Mesh(new LatheGeometry(rim, 56), chrome), new Mesh(new LatheGeometry(face, 56), enamel))
    cap.position.copy(curve.getPointAt(u))
    cap.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), curve.getTangentAt(u).multiplyScalar(dir)))
    piece.add(cap)
  }
  piece.traverse((o) => { o.castShadow = true })
  scene.add(piece)

  // Sombra proyectada sobre la página, como si la pieza colgara frente al papel.
  const paper = new Mesh(new PlaneGeometry(600, 600), new ShadowMaterial({ opacity: 0.13 }))
  paper.position.z = -46
  paper.receiveShadow = true
  scene.add(paper)
  const key = new DirectionalLight('#ffffff', 0.6)
  key.position.set(-80, 120, 230)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 14
  Object.assign(key.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 20, far: 520 })
  scene.add(key)

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z = 398 / Math.min(1, camera.aspect)
    camera.updateProjectionMatrix()
  }

  let rx = 0
  let ry = 0
  return {
    resize,
    render(t, px, py, scroll) {
      rx += (py * 0.16 - rx) * 0.06
      ry += (px * 0.34 - ry) * 0.06
      piece.rotation.set(0.1 + rx + scroll * 0.35 + Math.sin(t * 0.5) * 0.02, -0.4 + ry + Math.sin(t * 0.36) * 0.07 + scroll * 2.5, -0.1 + scroll * 0.18)
      piece.position.y = Math.sin(t * 0.6) * 1.4
      renderer.render(scene, camera)
    },
    dispose() {
      scene.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose() })
      chrome.dispose()
      enamel.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}
