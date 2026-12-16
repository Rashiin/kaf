import * as THREE from 'three';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/jsm/libs/meshopt_decoder.module.js';

/* Loads the car and sorts its parts. Returned root: metres, y up, nose towards +z, wheels on y = 0. */
export async function loadCar(url, onProgress) {
  const res = await fetch(url); if (!res.ok) throw new Error(`car ${res.status}`);
  const total = +res.headers.get('content-length') || 1856012, rd = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress?.(Math.min(1, got / total)); }
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await new Blob(parts).arrayBuffer(), ''), root = new THREE.Group(); root.add(g.scene);
  const by = {}, mats = {}; g.scene.traverse((o) => { if (o.name) by[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = false; const m = o.material; if (m.emissive && !m.emissiveMap && !/light$/i.test(m.name)) m.emissive.set(0); (mats[m.name] ??= { m, meshes: [] }).meshes.push(o); } });
  root.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()); g.scene.position.set(-c.x, -box.min.y, -c.z); root.updateMatrixWorld(true);
  return { root, by, mats, size: box.getSize(new THREE.Vector3()) };
}
