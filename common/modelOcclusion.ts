// Which of a model's points the camera sees: a ray from the camera to the point against a BVH of the model's own
// triangles. Loaded with a dynamic import() only by a page that has points, so three-mesh-bvh and the loaders stay
// out of the main bundle.
import { Box3, BufferGeometry, DoubleSide, Euler, Float32BufferAttribute, Quaternion, Ray, Vector3 } from 'three';
import type { Mesh } from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshBVH } from 'three-mesh-bvh';

export interface Occluder {
  // the middle of the file's bounding box, in the file's own frame (before the orientation turn)
  centre: Vector3;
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

// A point is given from the middle of the model with its case, since the file's origin moves between revisions of
// a model (WB-MSW v.4 once had it in the middle, then in a corner of its case). model-viewer hangs hotspots on the
// node above the turned model, not on the model: the point in the file's frame is turned by the same quaternion to
// land where it was meant.
export const placeHotspots = (
  hotspots: { position: number[]; normal?: number[] }[],
  orientation: string,
  centre: Vector3,
) => {
  const q = orientationQuaternion(orientation);
  return hotspots.map((h) => ({
    position: new Vector3(...h.position).add(centre).applyQuaternion(q),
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

  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const centre = new Box3().setFromObject(root, true).getCenter(new Vector3());
  // The triangles go into the BVH where the viewer shows them: turned, and in world coordinates.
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
    centre,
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
