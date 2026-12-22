import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
export async function mount(canvas, k, s) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const cam = new T.OrthographicCamera(-1.075, 1.075, 1.075, -1.075, 0.1, 15);
  cam.position.z = 5;
  renderer.setSize(850, 850, false);
  const scene = new T.Scene(),
    object = new T.Group();
  scene.add(object);
  if (k === 0) {
    const glb = await new GLTFLoader().loadAsync("/stone/handaxe.glb");
    object.add(glb.scene);
  } else {
    const clay = new T.MeshStandardMaterial({
        color: 0xd17a49,
        side: T.DoubleSide,
        roughness: 0.86,
      }),
      ink = new T.MeshStandardMaterial({ color: 0x34c9c4 }),
      gold = new T.MeshStandardMaterial({ color: 0xe8aa71 });
    const add = (geo, mat, x = 0, y = 0, z = 0) => {
      let m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      object.add(m);
      return m;
    };
    if (k === 1) {
      let pts = [
        [0, -0.89],
        [0.35, -0.89],
        [0.41, -0.79],
        [0.68, -0.48],
        [0.78, -0.16],
        [0.71, 0.22],
        [0.43, 0.5],
        [0.34, 0.73],
        [0.39, 0.87],
        [0.31, 0.88],
        [0.28, 0.72],
        [0.35, 0.49],
        [0.63, 0.18],
        [0.7, -0.1],
        [0.3, -0.8],
        [0, -0.8],
      ].map(([x, y]) => new T.Vector2(x, y));
      add(new T.LatheGeometry(new T.SplineCurve(pts).getPoints(128), 96), clay);
      for (const [y, r] of [
        [0.82, 0.39],
        [-0.18, 0.79],
        [-0.24, 0.782],
      ])
        add(new T.TorusGeometry(r, 0.015, 10, 100), gold, 0, y).rotation.x =
          Math.PI / 2;
      object.rotation.x = 0.2;
    } else {
      for (let [x, y, z] of [
        [-0.42, 0.63, 0],
        [0.42, 0.63, 0],
        [-0.64, -0.59, 0.14],
        [0, -0.59, -0.14],
        [0.64, -0.59, 0.14],
      ])
        add(new T.SphereGeometry(0.18, 48, 24), ink, x, y, z);
      for (let [x, y, w, a] of [
        [0, 0.63, 0.84, 1],
        [0, 0.315, 0.63, 0],
        [0, 0, 1.28, 1],
        [-0.64, -0.3, 0.6, 0],
        [0.64, -0.3, 0.6, 0],
        [0, -0.3, 0.6, 0],
      ])
        add(new T.CylinderGeometry(0.02, 0.02, w), gold, x, y).rotation.z =
          (a * Math.PI) / 2;
    }
    const sun = new T.DirectionalLight(0xffedcc, 3);
    sun.position.set(-3, 4, 3);
    scene.add(sun, new T.HemisphereLight(0xffffff, 0x745849, 1.25));
  }
  let frame,
    angle = 0,
    last = "";
  function render() {
    frame = requestAnimationFrame(render);
    if (!s.active || document.hidden) return;
    if (!s.paused) angle += 0.006;
    object.rotation.y = s.y + Math.sin(angle) * 0.15;
    const key = object.rotation.y + ":" + s.scale;
    if (key === last) return;
    last = key;
    cam.zoom = s.scale || 1;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  }
  render();
  return () => {
    cancelAnimationFrame(frame);
    object.traverse((n) => {
      n.geometry?.dispose();
      n.material?.map?.dispose();
      n.material?.dispose();
    });
    renderer.dispose();
  };
}
