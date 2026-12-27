import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CloudData } from './generators/cloud';
import {
  degreesFromSheetPlane,
  EDGE_ON_DIRECTION,
  OPENING_DIRECTION,
} from './generators/geometry';

const BASE_COLOUR = '#ff9dad';
const CUBE_COLOUR = '#64756f';
const SHEET_COLOURS = Array.from({ length: 15 }, (_, index) => {
  const colour = new THREE.Color();
  colour.setHSL(index / 15, 0.7, 0.68);
  return `#${colour.getHexString()}`;
});

function roundPointTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(16, 16, 14, 0, Math.PI * 2);
  context.fill();
  return new THREE.CanvasTexture(canvas);
}

export class PlaneCloudView {
  readonly camera: THREE.OrthographicCamera;
  readonly controls: OrbitControls;
  private readonly scene = new THREE.Scene();
  private readonly renderer: THREE.WebGLRenderer | null;
  private readonly context2d: CanvasRenderingContext2D | null = null;
  private readonly geometry = new THREE.BufferGeometry();
  private readonly material: THREE.PointsMaterial;
  private readonly points: THREE.Points;
  private cloud: CloudData | null = null;
  private colourSheets = false;
  private width = 1;
  private height = 1;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly onViewChange: (angle: number) => void;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly container: HTMLElement,
    onViewChange: (angle: number) => void,
  ) {
    this.onViewChange = onViewChange;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
    this.camera.up.set(0, 0, 1);
    try {
      const context = canvas.getContext('webgl2', {
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      if (!context) throw new Error('WebGL2 is unavailable.');
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        context,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.setClearColor('#101816');
      canvas.dataset.renderer = 'webgl';
    } catch {
      this.renderer = null;
      this.context2d = canvas.getContext('2d');
      if (!this.context2d) throw new Error('Neither WebGL nor Canvas 2D is available.');
      canvas.dataset.renderer = 'canvas-2d';
    }

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 0, 0);
    this.controls.enablePan = false;
    this.controls.enableDamping = false;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.8;
    this.controls.minZoom = 0.65;
    this.controls.maxZoom = 3;
    this.controls.addEventListener('change', () => this.changed());

    this.material = new THREE.PointsMaterial({
      size: 3.6,
      sizeAttenuation: false,
      map: roundPointTexture(),
      alphaTest: 0.5,
      vertexColors: true,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);
    const cube = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: CUBE_COLOUR, transparent: true, opacity: 0.42 }),
    );
    this.scene.add(cube);
    this.bindKeyboard();
    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.setAngleDegrees(40);
  }

  private changed(): void {
    this.onViewChange(this.getAngleDegrees());
    this.render();
  }

  getAngleDegrees(): number {
    return degreesFromSheetPlane(this.camera.position.clone().sub(this.controls.target).toArray());
  }

  setAngleDegrees(angle: number): void {
    const opening = new THREE.Vector3(...OPENING_DIRECTION).normalize();
    const edge = new THREE.Vector3(...EDGE_ON_DIRECTION).normalize();
    const fullTurn = new THREE.Quaternion().setFromUnitVectors(opening, edge);
    const partial = new THREE.Quaternion().slerp(fullTurn, 1 - angle / 40);
    const direction = opening.applyQuaternion(partial);
    this.camera.position.copy(direction.multiplyScalar(3));
    this.camera.lookAt(this.controls.target);
    this.controls.update();
    this.changed();
  }

  overview(): void {
    this.camera.zoom = 1;
    this.camera.updateProjectionMatrix();
    this.setAngleDegrees(40);
  }

  zoom(direction: 'in' | 'out'): void {
    const factor = direction === 'in' ? 1.18 : 1 / 1.18;
    this.camera.zoom = THREE.MathUtils.clamp(this.camera.zoom * factor, 0.65, 3);
    this.camera.updateProjectionMatrix();
    this.changed();
  }

  private bindKeyboard(): void {
    this.canvas.addEventListener('keydown', (event) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_', '0', 'Home'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      if (event.key === '0' || event.key === 'Home') return this.overview();
      if (event.key === '+' || event.key === '=') return this.zoom('in');
      if (event.key === '-' || event.key === '_') return this.zoom('out');
      const offset = this.camera.position.clone().sub(this.controls.target);
      if (event.key === 'ArrowLeft') offset.applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.075);
      if (event.key === 'ArrowRight') offset.applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.075);
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        const axis = new THREE.Vector3().crossVectors(offset, this.camera.up).normalize();
        offset.applyAxisAngle(axis, event.key === 'ArrowUp' ? 0.075 : -0.075);
      }
      this.camera.position.copy(this.controls.target).add(offset);
      this.camera.lookAt(this.controls.target);
      this.controls.update();
      this.changed();
    });
  }

  setData(cloud: CloudData): void {
    this.cloud = cloud;
    this.geometry.setAttribute('position', new THREE.BufferAttribute(cloud.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cloud.positions.length), 3));
    this.geometry.computeBoundingSphere();
    this.updateColours();
    this.render();
  }

  setColourSheets(enabled: boolean): void {
    this.colourSheets = enabled;
    this.updateColours();
    this.render();
  }

  private updateColours(): void {
    if (!this.cloud) return;
    const attribute = this.geometry.getAttribute('color') as THREE.BufferAttribute;
    const base = new THREE.Color(BASE_COLOUR);
    const colour = new THREE.Color();
    for (let index = 0; index < this.cloud.sheets.length; index += 1) {
      const sheet = this.cloud.sheets[index];
      if (this.colourSheets && sheet >= -5) colour.set(SHEET_COLOURS[sheet + 5]);
      else colour.copy(base);
      attribute.setXYZ(index, colour.r, colour.g, colour.b);
    }
    attribute.needsUpdate = true;
  }

  private resize(): void {
    this.width = Math.max(1, this.container.clientWidth);
    this.height = Math.max(1, this.container.clientHeight);
    const aspect = this.width / this.height;
    const vertical = 1.25;
    this.camera.left = -vertical * aspect / 2;
    this.camera.right = vertical * aspect / 2;
    this.camera.top = vertical / 2;
    this.camera.bottom = -vertical / 2;
    this.camera.updateProjectionMatrix();
    if (this.renderer) this.renderer.setSize(this.width, this.height, false);
    else {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * ratio);
      this.canvas.height = Math.round(this.height * ratio);
      this.context2d?.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    this.render();
  }

  private renderFallback(): void {
    const context = this.context2d!;
    context.fillStyle = '#101816';
    context.fillRect(0, 0, this.width, this.height);
    this.camera.updateMatrixWorld();
    const projected = new THREE.Vector3();
    const project = (x: number, y: number, z: number): [number, number] => {
      projected.set(x, y, z).project(this.camera);
      return [(projected.x * 0.5 + 0.5) * this.width, (-projected.y * 0.5 + 0.5) * this.height];
    };
    context.strokeStyle = CUBE_COLOUR;
    context.globalAlpha = 0.55;
    context.lineWidth = 1;
    const corners: [number, number, number][] = [];
    for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push([x, y, z]);
    for (let first = 0; first < corners.length; first += 1) {
      for (let second = first + 1; second < corners.length; second += 1) {
        const differences = corners[first].filter((value, axis) => value !== corners[second][axis]).length;
        if (differences !== 1) continue;
        const a = project(...corners[first]);
        const b = project(...corners[second]);
        context.beginPath(); context.moveTo(...a); context.lineTo(...b); context.stroke();
      }
    }
    if (!this.cloud) return;
    context.globalAlpha = 1;
    for (let index = 0; index < this.cloud.sheets.length; index += 1) {
      const [x, y] = project(this.cloud.positions[index * 3], this.cloud.positions[index * 3 + 1], this.cloud.positions[index * 3 + 2]);
      const sheet = this.cloud.sheets[index];
      context.fillStyle = this.colourSheets && sheet >= -5 ? SHEET_COLOURS[sheet + 5] : BASE_COLOUR;
      context.beginPath(); context.arc(x, y, 1.8, 0, Math.PI * 2); context.fill();
    }
  }

  render(): void {
    if (this.reducedMotion.matches) this.controls.enableDamping = false;
    if (this.renderer) this.renderer.render(this.scene, this.camera);
    else this.renderFallback();
  }

  getStats(): { renderer: string; points: number; drawCalls: number; triangles: number } {
    return {
      renderer: this.renderer ? 'webgl' : 'canvas-2d',
      points: this.cloud?.sheets.length ?? 0,
      drawCalls: this.renderer?.info.render.calls ?? 1,
      triangles: this.renderer?.info.render.triangles ?? 0,
    };
  }
}
