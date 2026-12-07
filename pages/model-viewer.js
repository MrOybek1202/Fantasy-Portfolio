import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.querySelector('canvas[data-model]');
const status = document.querySelector('#status');
try {
  const renderer = new T.WebGLRenderer({canvas, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = new T.Color(0x172b35);
  scene.add(new T.HemisphereLight(0xe7f2ff, 0x8c775f, 1.3));
  const light = new T.DirectionalLight(0xffead0, 2);
  light.position.set(3, 7, 5);
  scene.add(light);
  const camera = new T.PerspectiveCamera(42, 1, .01, 1000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  const {scene:model} = await new GLTFLoader().loadAsync(canvas.dataset.model);
  scene.add(model);
  const bounds = new T.Box3().setFromObject(model);
  const center = bounds.getCenter(new T.Vector3());
  const size = bounds.getSize(new T.Vector3());
  model.position.sub(center);
  const radius = size.length() / 2;
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  const distance = radius / Math.sin(T.MathUtils.degToRad(camera.fov/2)) * 1.15 / Math.min(1,camera.aspect);
  camera.position.set(distance*.45, distance*.18, distance);
  controls.minDistance = radius*.7;
  controls.maxDistance = distance*3;
  controls.update();
  status.hidden = true;
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene,camera);
  });
  addEventListener('pagehide', () => {
    observer.disconnect();
    renderer.setAnimationLoop(null);
    controls.dispose();
    renderer.dispose();
  }, {once:true});
} catch(error) {
  console.error(error);
  status.textContent = 'The 3D viewer failed to load. Refresh the page or go back to the world.';
}
