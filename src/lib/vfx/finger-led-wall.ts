import * as THREE from "three";

const columns = 56;
const rows = 16;
const pitch = .5;
const bezel = .0025;
export const FINGER_WALL_ASPECT = columns / rows;
export const FINGER_WALL_ORIGIN: [number, number, number] = [0, 1.15, -11.2];

// The two outer banks turn toward the audience. U follows distance along
// the cabinets so the same picture continues through both bends.
function fold(distance: number): [number, number] {
  const wing = Math.max(0, Math.abs(distance) - 6);
  return [Math.sign(distance) * (Math.min(6, Math.abs(distance)) + wing * Math.cos(.29)),
    wing * Math.sin(.29)];
}

export function makeFingerWall(cabinets: boolean) {
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  function quad(corners: number[][]) {
    const start = positions.length / 3;
    for (const [u, y, depth] of corners) {
      const [x, z] = fold(u);
      positions.push(x, y, z + depth);
      uvs.push(u / (columns * pitch) + .5, y / (rows * pitch));
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  for (let col = 0; col < columns; col++) {
    const edge = Math.min(col, columns - 1 - col);
    const height = rows - Math.max(0, 3 - Math.floor(edge / 3));
    const x = (col - columns / 2) * pitch;
    if (cabinets) {
      const top = height * pitch;
      // Dark chassis show through the module joints and cap the stepped shoulders.
      quad([[x,0,-.012],[x+pitch,0,-.012],[x+pitch,top,-.012],[x,top,-.012]]);
      quad([[x,top,-.012],[x+pitch,top,-.012],[x+pitch,top,-.22],[x,top,-.22]]);
      for (const side of [x, x+pitch])
        quad([[side,0,-.22],[side,0,-.012],[side,top,-.012],[side,top,-.22]]);
      continue;
    }
    for (let row = 0; row < height; row++) {
      const left = x + bezel, right = x + pitch - bezel;
      const bottom = row * pitch + bezel, top = (row + 1) * pitch - bezel;
      quad([[left,bottom,0],[right,bottom,0],[right,top,0],[left,top,0]]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
