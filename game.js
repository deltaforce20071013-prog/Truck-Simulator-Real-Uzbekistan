
import * as THREE from "three";
import { GLTFLoader } from
"https://cdn.jsdelivr.net/npm/three@0.185.0/examples/jsm/loaders/GLTFLoader.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b9d8);
scene.fog = new THREE.Fog(0x87b9d8, 80, 180);

const camera = new THREE.PerspectiveCamera(
  65, innerWidth / innerHeight, 0.1, 300
);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "high-performance"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.querySelector("#game").appendChild(renderer.domElement);

// Yorug'lik
scene.add(new THREE.HemisphereLight(0xffffff, 0x596b45, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-30, 60, 20);
scene.add(sun);

// Xarita
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x668b4d })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// Asfalt yo'l
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 100),
  new THREE.MeshStandardMaterial({ color: 0x383b3e })
);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.02;
scene.add(road);

// Volvo modelini yuklash
const loader = new GLTFLoader();

let truck = null;

loader.load(
  "https://github.com/deltaforce20071013-prog/Truck-Simulator-Real-Uzbekistan/releases/download/v1.0.0/caminhao_volvo_fh_750.glb",

  (gltf) => {
    truck = gltf.scene;

    // O'lchamni moslashtirish
    const box = new THREE.Box3().setFromObject(truck);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    const scale = 4.2 / size.y;
    truck.scale.setScalar(scale);

    truck.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale
    );

    scene.add(truck);

    console.log("VOLVO FH YUKLANDI!");
  },

  (progress) => {
    if (progress.total > 0) {
      console.log(
        Math.round(progress.loaded / progress.total * 100) + "%"
      );
    }
  },

  (error) => {
    console.error("VOLVO YUKLANMADI:", error);
  }
);

// Kamera
camera.position.set(7, 5, 10);
camera.lookAt(0, 2, 0);

// Yuklanish yozuvi
const loading = document.createElement("div");
loading.textContent = "VOLVO YUKLANMOQDA...";
loading.style.cssText =
  "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:white;font:bold 20px Arial;z-index:10";
document.body.appendChild(loading);

const check = setInterval(() => {
  if (truck) {
    loading.remove();
    clearInterval(check);
  }
}, 200);

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
