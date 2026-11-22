// Which of a model's points the camera sees: a ray from the camera to the point against a BVH of the model's own
// triangles. Loaded with a dynamic import() only by a page that has points, so three-mesh-bvh and the loaders stay
// out of the main bundle.
import { BufferGeometry, DoubleSide, Euler, Float32BufferAttribute, Quaternion, Ray, Vector3 } from 'three';
import type { Mesh } from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshBVH } from 'three-mesh-bvh';

export interface Occluder {
  // P, N and C are in the frame the hotspots live in (see placeHotspots); N is a unit vector
  visible: (point: Vector3, normal: Vector3, camera: Vector3) => boolean;
}

// An angle as model-viewer reads it: degrees, or radians when it has the unit or none
const angle = (value: string) => (value.endsWith('deg') ? (parseFloat(value) * Math.PI) / 180 : parseFloat(value));

// The turn model-viewer gives the model for its `orientation` attribute, "roll pitch yaw"
const orientationQuaternion = (orientation: string) => {
  const [roll, pitch, yaw] = orientation.trim().split(/\s+/).map(angle);
  return new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'));
};

// model-viewer hangs hotspots on the node above the turned model, not on the model: a point given in the file's own
// frame has to be turned by the same quaternion to land where it was meant.
export const placeHotspots = (
  hotspots: { position: number[]; normal?: number[] }[],
  orientation: string,
) => {
  const q = orientationQuaternion(orientation);
  return hotspots.map((h) => ({
    position: new Vector3(...h.position).applyQuaternion(q),
    normal: new Vector3(...(h.normal || [0, 1, 0])).applyQuaternion(q).normalize(),
  }));
};

// The camera sits on a sphere round the target, as model-viewer orbits it, in the same frame as the hotspots.
export const cameraPosition = (viewer: any) => {
  const { theta, phi, radius } = viewer.getCameraOrbit();
  const target = viewer.getCameraTarget();
  return new Vector3(
    target.x + radius * Math.sin(phi) * Math.sin(theta),
    target.y + radius * Math.cos(phi),
    target.z + radius * Math.sin(phi) * Math.cos(theta),
  );
};

export const loadOccluder = async (url: string, orientation: string): Promise<Occluder> => {
  // the decoder files model-viewer already fetched are in the browser's cache, as is the model itself
  const draco = new DRACOLoader().setDecoderPath('/_nuxt/draco/');
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(url);
  draco.dispose();

  // The triangles go into the BVH where the viewer shows them: turned, and in world coordinates.
  const root = gltf.scene;
  root.quaternion.copy(orientationQuaternion(orientation));
  root.updateMatrixWorld(true);
  const positions: number[] = [];
  const vertex = new Vector3();
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) {
      return;
    }
    const position = mesh.geometry.getAttribute('position');
    const index = mesh.geometry.index;
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i++) {
      vertex.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
      positions.push(vertex.x, vertex.y, vertex.z);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new Vector3());
  // A point sits on the surface of a part, so a ray to it meets that very surface: a hit this close to the point
  // is the point's own part and does not hide it.
  const tolerance = 0.06 * Math.max(size.x, size.y, size.z);
  const bvh = new MeshBVH(geometry);

  const ray = new Ray();
  const toPoint = new Vector3();
  return {
    visible: (point, normal, camera) => {
      toPoint.subVectors(point, camera);
      // the point's side of the surface faces away from the camera
      if (normal.dot(toPoint) >= 0) {
        return false;
      }
      const distance = toPoint.length();
      ray.set(camera, toPoint.divideScalar(distance));
      const hit = bvh.raycastFirst(ray, DoubleSide);
      return !hit || hit.distance > distance - tolerance;
    },
  };
};
