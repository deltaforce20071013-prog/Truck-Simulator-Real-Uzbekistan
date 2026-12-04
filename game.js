
import * as THREE from "three";

import { GLTFLoader } from
"https://cdn.jsdelivr.net/npm/three@0.185.0/examples/jsm/loaders/GLTFLoader.js";

// MODEL MANZILI
const VOLVO_URL =
"https://github.com/deltaforce20071013-prog/Truck-Simulator-Real-Uzbekistan/releases/download/v1.0.0/caminhao_volvo_fh_750.glb";

// HTML ELEMENTLAR
const $ = id => document.getElementById(id);

const boot = $("boot-screen");
const selection = $("selection-screen");
const modelLoading = $("model-loading");
const hud = $("hud");
const controls = $("controls");

const startButton = $("start-button");
const retryButton = $("retry-button");
const backButton = $("back-button");

const progressFill = $("progress-fill");
const progressText = $("progress-text");
const errorMessage = $("error-message");

// SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b9d8);
scene.fog = new THREE.Fog(0x87b9d8, 80, 180);

const camera = new THREE.PerspectiveCamera(
  65,
  innerWidth / innerHeight,
  0.1,
  300
);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "high-performance"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));

document.querySelector("#game").appendChild(
  renderer.domElement
);

// LIGHTS
scene.add(
  new THREE.HemisphereLight(0xffffff, 0x596b45, 2)
);

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-30, 60, 20);
scene.add(sun);

// MAP 100 x 100 METR
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x668b4d })
);

ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 100),
  new THREE.MeshStandardMaterial({ color: 0x383b3e })
);

road.rotation.x = -Math.PI / 2;
road.position.y = 0.02;
scene.add(road);

// STATE
let truck = null;
let loading = false;
let cameraMode = 0;

// STARTUP
function showSelection() {
  boot.classList.add("hidden");
  selection.classList.remove("hidden");
}

setTimeout(showSelection, 1200);

// CAMERA
function updateCamera() {
  if (!truck) return;

  const offset = cameraMode === 0
    ? new THREE.Vector3(7, 5, 10)
    : new THREE.Vector3(0, 2.5, -2);

  camera.position.copy(truck.position).add(offset);
  camera.lookAt(truck.position.x, 1.8, truck.position.z);
}

// LOADING UI
function showLoading() {
  selection.classList.add("hidden");
  modelLoading.classList.remove("hidden");

  $("loading-title").textContent = "VOLVO FH 750";
  $("loading-detail").textContent = "TRUCK YUKLANMOQDA...";

  progressFill.style.width = "0%";
  progressText.textContent = "0%";
  errorMessage.textContent = "";

  retryButton.classList.add("hidden");
  backButton.classList.add("hidden");
}

// ERROR UI
function showError(message) {
  loading = false;

  $("loading-detail").textContent =
    "TRUCK YUKLANMADI!";

  errorMessage.textContent = message;

  retryButton.classList.remove("hidden");
  backButton.classList.remove("hidden");
}

// LOAD TRUCK
function loadVolvo() {
  if (loading) return;

  loading = true;
  showLoading();

  const manager = new THREE.LoadingManager();

  manager.onError = url => {
    console.error("Yuklash xatosi:", url);
  };

  const loader = new GLTFLoader(manager);
  loader.setCrossOrigin("anonymous");

  loader.load(
    VOLVO_URL,

    (gltf) => {
      try {
        const model = gltf.scene;

        // MODEL O'LCHAMLARI
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());

        if (!size.x || !size.y || !size.z) {
          throw new Error("Model o'lchamlari noto'g'ri.");
        }

        // TAXMINAN 4.2 METR BALANDLIK
        const scale = 4.2 / size.y;

        const root = new THREE.Group();

        model.scale.setScalar(scale);

        model.position.set(
          -center.x * scale,
          -bounds.min.y * scale,
          -center.z * scale
        );

        root.add(model);
        scene.add(root);

        truck = root;
        truck.position.set(0, 0, 0);

        // MATERIAL VA SOYA SOZLAMALARI
        model.traverse(object => {
          if (object.isMesh) {
            object.frustumCulled = true;
          }
        });

        progressFill.style.width = "100%";
        progressText.textContent = "100%";

        $("loading-detail").textContent =
          "VOLVO TAYYOR!";

        setTimeout(() => {
          modelLoading.classList.add("hidden");
          hud.classList.remove("hidden");
          controls.classList.remove("hidden");

          updateCamera();
          loading = false;
        }, 700);

        console.log("VOLVO FH 750 MUVAFFAQIYATLI YUKLANDI");

      } catch (error) {
        showError("Modelni tayyorlash xatosi: " + error.message);
      }
    },

    (event) => {
      if (event.total > 0) {
        const percent = Math.round(
          event.loaded / event.total * 100
        );

        progressFill.style.width = percent + "%";
        progressText.textContent = percent + "%";
      } else {
        const mb = (event.loaded / 1024 / 1024).toFixed(1);
        progressText.textContent = mb + " MB yuklandi";
      }
    },

    (error) => {
      console.error("VOLVO LOAD ERROR:", error);

      showError(
        "Model yuklanmadi. Internet, GitHub Releases manzili yoki CORS xatosini tekshiring. Batafsil xato: " +
        (error.message || "Noma'lum xato")
      );
    }
  );
}

// BUTTONS
startButton.addEventListener("click", loadVolvo);
retryButton.addEventListener("click", loadVolvo);

backButton.addEventListener("click", () => {
  modelLoading.classList.add("hidden");
  selection.classList.remove("hidden");
  loading = false;
});

$("camera").addEventListener("click", () => {
  cameraMode = 1 - cameraMode;
  updateCamera();
});

// RENDER
function animate() {
  requestAnimationFrame(animate);

  renderer.render(scene, camera);
}

animate();

// RESIZE
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
});
