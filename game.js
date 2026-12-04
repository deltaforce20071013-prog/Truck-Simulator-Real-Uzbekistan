
import * as THREE from "three";
import { GLTFLoader } from
"https://cdn.jsdelivr.net/npm/three@0.185.0/examples/jsm/loaders/GLTFLoader.js";

const VOLVO_URL = "./models/caminhao_volvo_fh_750.glb";

const $ = id => document.getElementById(id);

// EKRANLAR
const boot = $("boot-screen");
const selection = $("selection-screen");
const loadingScreen = $("model-loading");
const hud = $("hud");
const controls = $("controls");

const startButton = $("start-button");
const retryButton = $("retry-button");
const backButton = $("back-button");

const progressFill = $("progress-fill");
const progressText = $("progress-text");
const errorMessage = $("error-message");

const speedDisplay = $("speed");
const gearDisplay = $("gear");

// THREE.JS
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b9d8);
scene.fog = new THREE.Fog(0x87b9d8, 100, 300);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  500
);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
$("game").appendChild(renderer.domElement);

// YORUG'LIK
scene.add(new THREE.HemisphereLight(0xffffff, 0x667755, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-40, 70, 30);
scene.add(sun);

// YER
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ color: 0x668b4d })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// YO'L
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 300),
  new THREE.MeshStandardMaterial({ color: 0x383b3e })
);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.03;
scene.add(road);

// YO'L CHIZIQLARI
for (let z = -140; z <= 140; z += 12) {
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.05, z);
  scene.add(line);
}

// O'YIN O'ZGARUVCHILARI
let truck = null;
let speed = 0;
let steering = 0;
let cameraMode = 0;
let loading = false;

const clock = new THREE.Clock();

const pressed = {
  gas: false,
  brake: false,
  left: false,
  right: false
};

// MENYU
function showMenu() {
  boot?.classList.add("hidden");
  selection?.classList.remove("hidden");
}

setTimeout(showMenu, 500);

// YUKLANISH
function showLoading() {
  selection?.classList.add("hidden");
  loadingScreen?.classList.remove("hidden");

  $("loading-title").textContent = "VOLVO FH 750";
  $("loading-detail").textContent = "TRUCK YUKLANMOQDA...";

  progressFill.style.width = "0%";
  progressText.textContent = "0%";
  errorMessage.textContent = "";

  retryButton?.classList.add("hidden");
  backButton?.classList.add("hidden");
}

function showError(message) {
  loading = false;
  $("loading-detail").textContent = "XATOLIK!";
  errorMessage.textContent = message;

  retryButton?.classList.remove("hidden");
  backButton?.classList.remove("hidden");
}

// KAMERA
function updateCamera() {
  if (!truck) return;

  const yaw = truck.rotation.y;

  if (cameraMode === 0) {
    const offset = new THREE.Vector3(0, 6, 13);
    offset.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      yaw
    );

    camera.position.copy(truck.position).add(offset);
    camera.lookAt(
      truck.position.x,
      truck.position.y + 2,
      truck.position.z
    );
  } else {
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      yaw
    );

    camera.position.set(
      truck.position.x,
      truck.position.y + 2.7,
      truck.position.z
    );

    camera.lookAt(
      truck.position.x + forward.x * 20,
      truck.position.y + 2.5,
      truck.position.z + forward.z * 20
    );
  }
}

// VOLVO MODELNI YUKLASH
function loadVolvo() {
  if (loading || truck) return;

  loading = true;
  showLoading();

  const loader = new GLTFLoader();

  loader.load(
    VOLVO_URL,
    gltf => {
      try {
        const model = gltf.scene;

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());

        if (size.y <= 0) {
          throw new Error("Model o'lchami noto'g'ri");
        }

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

        progressFill.style.width = "100%";
        progressText.textContent = "100%";

        $("loading-detail").textContent = "VOLVO TAYYOR!";

        setTimeout(() => {
          loadingScreen.classList.add("hidden");
          hud.classList.remove("hidden");
          controls.classList.remove("hidden");

          loading = false;
          updateCamera();
        }, 500);

      } catch (error) {
        console.error(error);
        showError(error.message);
      }
    },

    event => {
      if (event.total > 0) {
        const percent = Math.round(
          event.loaded / event.total * 100
        );

        progressFill.style.width = percent + "%";
        progressText.textContent = percent + "%";
      }
    },

    error => {
      console.error(error);
      showError("Volvo yuklanmadi. Internetni tekshiring.");
    }
  );
}

// TUGMALAR
startButton?.addEventListener("click", loadVolvo);
retryButton?.addEventListener("click", loadVolvo);

backButton?.addEventListener("click", () => {
  loadingScreen.classList.add("hidden");
  selection.classList.remove("hidden");
  loading = false;
});

$("camera")?.addEventListener("click", () => {
  cameraMode = 1 - cameraMode;
  updateCamera();
});

// TELEFONDA BOSHQARISH
document.querySelectorAll("#controls [data-control]").forEach(button => {
  const action = button.dataset.control;

  if (!(action in pressed)) return;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    pressed[action] = true;

    if (button.setPointerCapture) {
      button.setPointerCapture(event.pointerId);
    }
  });

  const release = event => {
    event.preventDefault();
    pressed[action] = false;
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", () => {
    pressed[action] = false;
  });

  button.addEventListener("contextmenu", event => {
    event.preventDefault();
  });
});

// HARAKAT FIZIKASI
function drive(dt) {
  if (!truck) return;

  // GAZ
  if (pressed.gas) {
    speed += 7 * dt;
  }

  // TORMOZ
  if (pressed.brake) {
    if (speed > 0) {
      speed -= 12 * dt;
    } else {
      speed -= 5 * dt;
    }
  }

  // GAZ BOSILMAGANDA SEKINLASHISH
  if (!pressed.gas && !pressed.brake) {
    speed *= Math.pow(0.985, dt * 60);
  }

  speed = THREE.MathUtils.clamp(speed, -8, 35);

  // BURILISH
  steering = 0;

  if (pressed.left) steering = 1;
  if (pressed.right) steering = -1;

  const steeringPower = Math.min(Math.abs(speed) / 4, 1);

  truck.rotation.y +=
    steering * steeringPower * 0.8 * dt *
    (speed >= 0 ? 1 : -1);

  // OLDINGA VA ORQAGA HARAKAT
  const direction = new THREE.Vector3(
    Math.sin(truck.rotation.y),
    0,
    -Math.cos(truck.rotation.y)
  );

  truck.position.addScaledVector(direction, speed * dt);

  // HUD
  speedDisplay.textContent = Math.round(Math.abs(speed) * 3.6);

  if (speed > 0.3) {
    gearDisplay.textContent = "D";
  } else if (speed < -0.3) {
    gearDisplay.textContent = "R";
  } else {
    gearDisplay.textContent = "N";
  }

  updateCamera();
}

// O'YIN SIKLI
function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  drive(dt);
  renderer.render(scene, camera);
}

animate();

// EKRAN O'LCHAMI
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});

// SAHIFA YOPILGANDA BOSILGAN TUGMALARNI TO'XTATISH
window.addEventListener("blur", () => {
  Object.keys(pressed).forEach(key => {
    pressed[key] = false;
  });
});
    
