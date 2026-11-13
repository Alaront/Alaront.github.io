export interface ModelParity {
  meshes: number
  triangles: number
  size: [number, number, number]
}

export const modelParity: Record<string, ModelParity> = {
  'monitor-crt': { meshes: 35, triangles: 2056, size: [1.9, 1.85, 3.12] },
  'server-rack': { meshes: 137, triangles: 3296, size: [1.71, 2.78, 1.57] },
  'pc-tower': { meshes: 13, triangles: 184, size: [0.6, 1.2, 1.13] },
  keyboard: { meshes: 59, triangles: 936, size: [1.1, 0.08, 1.11] },
  mouse: { meshes: 3, triangles: 264, size: [0.17, 0.05, 0.8] },
  mug: { meshes: 3, triangles: 216, size: [0.25, 0.15, 0.18] },
  'office-chair': { meshes: 13, triangles: 424, size: [0.89, 1.09, 0.93] },
  'desk-lamp': { meshes: 5, triangles: 216, size: [0.58, 0.78, 0.36] },
  'tape-stacks': { meshes: 24, triangles: 288, size: [0.7, 0.3, 0.3] },
  'fire-extinguisher': { meshes: 4, triangles: 340, size: [0.27, 0.55, 0.21] },
  'wall-clock': { meshes: 5, triangles: 356, size: [0.65, 0.65, 0.07] },
  'warning-sign': { meshes: 1, triangles: 2, size: [1.8, 0.56, 0] },
  'server-room': { meshes: 1620, triangles: 46384, size: [9.4, 3.9, 9.54] },
}
