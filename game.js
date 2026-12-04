
import * as THREE from "three";
import { GLTFLoader } from
"https://cdn.jsdelivr.net/npm/three@0.185.0/examples/jsm/loaders/GLTFLoader.js";

const VOLVO_URL = "./models/caminhao_volvo_fh_750.glb";
const $ = id => document.getElementById(id);

// ELEMENTS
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

const speedDisplay = $("speed");
const gearDisplay = $("gear");

// THREE.JS SCENE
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

document.querySelector("#game").appendChild(renderer.domElement);

// LIGHTS
scene.add(
  new THREE.HemisphereLight(0xffffff, 0x596b45, 2)
);

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-30, 60, 20);
scene.add(sun);

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x668b4d })
);

ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// ROAD
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 100),
  new THREE.MeshStandardMaterial({ color: 0x383b3e })
);

road.rotation.x = -Math.PI / 2;
road.position.y = 0.02;
scene.add(road);

// ROAD LINES
for (let z = -45; z <= 45; z += 10) {
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 4),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );

  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.04, z);
  scene.add(line);
}

// GAME VARIABLES
let truck = null;
let loading = false;
let cameraMode = 0;
let speed = 0;
let steering = 0;

const clock = new THREE.Clock();

const pressed = {
  left: false,
  right: false,
  gas: false,
  brake: false
};

// MENU
function showSelection() {
  boot?.classList.add("hidden");
  selection?.classList.remove("hidden");
}

setTimeout(showSelection, 1200);

// LOADING SCREEN
function showLoading() {
  selection?.classList.add("hidden");
  modelLoading?.classList.remove("hidden");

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

  $("loading-detail").textContent = "TRUCK YUKLANMADI!";
  errorMessage.textContent = message;

  retryButton?.classList.remove("hidden");
  backButton?.classList.remove("hidden");
}

// CAMERA
function updateCamera() {
  if (!truck) return;

  const yaw = truck.rotation.y;

  if (cameraMode === 0) {
    // THIRD PERSON
    const offset = new THREE.Vector3(7, 5, 10);

    offset.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      yaw
    );

    camera.position.copy(truck.position).add(offset);

    camera.lookAt(
      truck.position.x,
      truck.position.y + 1.8,
      truck.position.z
    );
  } else {
    // FIRST PERSON
    const front = new THREE.Vector3(0, 0, -1);

    front.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      yaw
    );

    camera.position.set(
      truck.position.x,
      truck.position.y + 2.5,
      truck.position.z
    );

    camera.lookAt(
      truck.position.x + front.x * 15,
      truck.position.y + 2.2,
      truck.position.z + front.z * 15
    );
  }
}

// LOAD MODEL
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

        if (!size.x || !size.y || !size.z) {
          throw new Error("Model o'lchamlari noto'g'ri");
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

        model.traverse(object => {
          if (object.isMesh) {
            object.frustumCulled = true;
          }
        });

        progressFill.style.width = "100%";
        progressText.textContent = "100%";

        $("loading-detail").textContent = "VOLVO TAYYOR!";

        setTimeout(() => {
          modelLoading.classList.add("hidden");
          hud.classList.remove("hidden");
          controls.classList.remove("hidden");

          loading = false;
          updateCamera();
        }, 700);

      } catch (error) {
        console.error(error);
        showError("Model xatosi: " + error.message);
      }
    },

    event => {
      // FOIZNI 0-100 ORALIG'IDA USHLASH
      if (event.total > 0) {
        const rawPercent =
          (event.loaded / event.total) * 100;

        const percent = Math.min(
          100,
          Math.max(0, Math.round(rawPercent))
        );

        progressFill.style.width = percent + "%";
        progressText.textContent = percent + "%";
      } else {
        // Server umumiy hajmni bermasa foiz ko'rsatmaymiz
        progressText.textContent =
          (event.loaded / 1048576).toFixed(1) + " MB";
      }
    },

    error => {
      console.error("VOLVO LOAD ERROR:", error);

      showError(
        "Volvo modeli yuklanmadi. Internetni tekshiring."
      );
    }
  );
}

// START / RETRY
startButton?.addEventListener("click", loadVolvo);
retryButton?.addEventListener("click", loadVolvo);

backButton?.addEventListener("click", () => {
  modelLoading.classList.add("hidden");
  selection.classList.remove("hidden");
  loading = false;
});

// CAMERA BUTTON
$("camera")?.addEventListener("click", () => {
  cameraMode = 1 - cameraMode;
  updateCamera();
});

// TOUCH CONTROLS
document.querySelectorAll("#controls button[data-control]")
.forEach(button => {
  const action = button.dataset.control;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();

    pressed[action] = true;

    button.setPointerCapture(event.pointerId);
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
});

// DRIVING PHYSICS
function drive(dt) {
  if (!truck) return;

  if (pressed.gas) {
    speed += 3.2 * dt;
  } else if (pressed.brake) {
    speed -= 8 * dt;
  } else {
    speed *= Math.pow(0.985, dt * 60);
  }

  speed = THREE.MathUtils.clamp(speed, -5, 25);

  steering = 0;

  if (pressed.left) steering = 1;
  if (pressed.right) steering = -1;

  const steeringPower = Math.min(
    Math.abs(speed) / 5,
    1
  );

  truck.rotation.y +=
    steering *
    steeringPower *
    0.85 *
    dt *
    (speed >= 0 ? 1 : -1);

  const direction = new THREE.Vector3(
    Math.sin(truck.rotation.y),
    0,
    -Math.cos(truck.rotation.y)
  );

  truck.position.addScaledVector(direction, speed * dt);

  // MAP BOUNDARIES
  truck.position.x = THREE.MathUtils.clamp(
    truck.position.x,
    -45,
    45
  );

  truck.position.z = THREE.MathUtils.clamp(
    truck.position.z,
    -45,
    45
  );

  // SPEED DISPLAY
  if (speedDisplay) {
    speedDisplay.textContent =
      Math.round(Math.abs(speed) * 3.6);
  }

  // GEAR DISPLAY
  if (gearDisplay) {
    if (speed > 0.3) {
      gearDisplay.textContent = "D";
    } else if (speed < -0.3) {
      gearDisplay.textContent = "R";
    } else {
      gearDisplay.textContent = "N";
    }
  }

  updateCamera();
}

// ANIMATION
function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  drive(dt);

  renderer.render(scene, camera);
}

animate();

// SCREEN RESIZE
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
});
    
