const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Add FPS counter in top right
const fpsElement = document.createElement('div');
fpsElement.style.position = 'absolute';
fpsElement.style.top = '10px';
fpsElement.style.right = '10px';
fpsElement.style.color = '#fff';
fpsElement.style.fontFamily = 'monospace';
fpsElement.style.fontSize = '18px';
fpsElement.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
fpsElement.style.padding = '5px 10px';
fpsElement.style.borderRadius = '5px';
fpsElement.style.zIndex = '1000';
fpsElement.textContent = 'FPS: 0';
document.body.appendChild(fpsElement);

// Add attribution text in bottom left
const attributionElement = document.createElement('div');
attributionElement.style.position = 'absolute';
attributionElement.style.bottom = '10px';
attributionElement.style.left = '10px';
attributionElement.style.color = '#fff';
attributionElement.style.fontFamily = 'Arial, sans-serif';
attributionElement.style.fontSize = '14px';
attributionElement.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
attributionElement.style.padding = '5px 10px';
attributionElement.style.borderRadius = '5px';
attributionElement.style.zIndex = '1000';
attributionElement.textContent = 'Made by Thomas Ma 2025';
document.body.appendChild(attributionElement);

// FPS calculation
let frameCount = 0;
let lastTime = performance.now();
let fps = 0;

// Function to create a programmatic checkerboard texture
function createCheckerboardTexture(size = 512, tiles = 8) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    const tileSize = size / tiles;
    
    for (let y = 0; y < tiles; y++) {
        for (let x = 0; x < tiles; x++) {
            const isEven = (x + y) % 2 === 0;
            ctx.fillStyle = isEven ? '#ffffff' : '#000000';
            ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
        }
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(10, 10);
    return texture;
}

// Load checkerboard texture with proper configuration
const textureLoader = new THREE.TextureLoader();
let checkerTexture = createCheckerboardTexture(); // Create programmatic texture as default

// Try to load the PNG file, fallback to programmatic if it fails
textureLoader.load(
    'checkerboard.png',
    // onLoad callback
    function(texture) {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(10, 10);
        checkerTexture = texture;
        // Update the plane material with the loaded texture
        if (plane && plane.material) {
            plane.material.map = checkerTexture;
            plane.material.needsUpdate = true;
        }
        console.log('Checkerboard texture loaded successfully');
    },
    // onProgress callback (optional)
    undefined,
    // onError callback - use programmatic texture
    function(error) {
        console.warn('Could not load checkerboard.png, using programmatic checkerboard:', error);
        // checkerTexture is already set to programmatic version
    }
);

const cylGeo = new THREE.CylinderGeometry(0.3, 0.3, 1.5, 32);
const cylMat = new THREE.MeshStandardMaterial({ color: 0x777777 });
const cylinder = new THREE.Mesh(cylGeo, cylMat);
cylinder.castShadow = true;
cylinder.position.set(0, 1, 0);
scene.add(cylinder);

// Create the floor plane with checkerboard texture
const planeGeometry = new THREE.PlaneGeometry(100, 100);
const planeMaterial = new THREE.MeshStandardMaterial({ 
    map: checkerTexture,
    side: THREE.DoubleSide,
    roughness: 0.8
});
const plane = new THREE.Mesh(planeGeometry, planeMaterial);
plane.rotation.x = -Math.PI / 2;
plane.position.y = -2;
plane.receiveShadow = true;
scene.add(plane);

// Add ambient light
const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
scene.add(ambientLight);

// Add hemisphere light
const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x080820, 0.5);
scene.add(hemisphereLight);

// Add a spotlight
const spotLight = new THREE.SpotLight(0xffd700, 1);
spotLight.position.set(0, 10, 5);
spotLight.castShadow = true;
spotLight.angle = 0.3;
spotLight.penumbra = 0.2;
spotLight.decay = 2;
spotLight.distance = 50;
scene.add(spotLight);

// Add a visual representation for the light
const lightGizmo = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd700 })
);
lightGizmo.position.copy(spotLight.position);
scene.add(lightGizmo);

camera.position.set(0, 5, 15);

// WASD movement controls
const keys = {
    w: false,
    a: false,
    s: false,
    d: false,
    q: false, // Up
    e: false  // Down
};

const moveSpeed = 0.1;
const rotationSpeed = 0.003;

// Mouse look controls
let isMouseLookActive = false;
let mouseX = 0;
let mouseY = 0;
let euler = new THREE.Euler(0, 0, 0, 'YXZ');
let PI_2 = Math.PI / 2;

// Keyboard event listeners
window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key in keys) {
        keys[key] = true;
        event.preventDefault();
    }
});

window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key in keys) {
        keys[key] = false;
        event.preventDefault();
    }
});

// Mouse look event listeners
let previousMouseX = 0;
let previousMouseY = 0;

document.addEventListener('mousedown', (event) => {
    if (event.button === 0) { // Left mouse button
        isMouseLookActive = true;
        previousMouseX = event.clientX;
        previousMouseY = event.clientY;
        renderer.domElement.requestPointerLock();
        event.preventDefault();
    }
});

document.addEventListener('mouseup', (event) => {
    if (event.button === 0) {
        isMouseLookActive = false;
        document.exitPointerLock();
    }
});

document.addEventListener('mousemove', (event) => {
    if (isMouseLookActive && document.pointerLockElement === renderer.domElement) {
        const movementX = event.movementX || event.mozMovementX || event.webkitMovementX || 0;
        const movementY = event.movementY || event.mozMovementY || event.webkitMovementY || 0;
        
        euler.setFromQuaternion(camera.quaternion);
        euler.y -= movementX * rotationSpeed;
        euler.x -= movementY * rotationSpeed;
        euler.x = Math.max(-PI_2, Math.min(PI_2, euler.x)); // Limit vertical rotation
        camera.quaternion.setFromEuler(euler);
    }
});

// Handle pointer lock change
document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== renderer.domElement) {
        isMouseLookActive = false;
    }
});

document.addEventListener('mozpointerlockchange', () => {
    if (document.mozPointerLockElement !== renderer.domElement) {
        isMouseLookActive = false;
    }
});

document.addEventListener('webkitpointerlockchange', () => {
    if (document.webkitPointerLockElement !== renderer.domElement) {
        isMouseLookActive = false;
    }
});

let currentObject = null;

function createObject(type) {
    if (currentObject) {
        scene.remove(currentObject);
    }

    let geometry;
    switch (type) {
        case 'cube':
            geometry = new THREE.BoxGeometry(2, 2, 2);
            break;
        case 'sphere':
            geometry = new THREE.SphereGeometry(1.5, 32, 32);
            break;
        case 'cone':
            geometry = new THREE.ConeGeometry(1.5, 3, 32);
            break;
        case 'torus':
            geometry = new THREE.TorusGeometry(1.5, 0.5, 16, 100);
            break;
        default:
            geometry = new THREE.BoxGeometry(2, 2, 2);
    }

    const material = new THREE.MeshStandardMaterial({ color: 0x00ff00, roughness: 0.5, metalness: 0.5 });
    currentObject = new THREE.Mesh(geometry, material);
    currentObject.castShadow = true;
    currentObject.position.y = -0.5;
    scene.add(currentObject);
}

// Create default object
createObject('cube');

// Setup UI elements if they exist
const objectButtons = document.querySelectorAll('#object-selector button');
if (objectButtons.length > 0) {
    objectButtons.forEach(button => {
        button.addEventListener('click', () => {
            const objectType = button.getAttribute('data-object');
            createObject(objectType);
            objectButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
        });
    });
    const defaultButton = document.querySelector('[data-object="cube"]');
    if (defaultButton) defaultButton.classList.add('active');
}

const intensitySlider = document.getElementById('intensity-slider');
if (intensitySlider) {
    intensitySlider.addEventListener('input', (event) => {
        spotLight.intensity = event.target.value;
    });
}

const colorSwatches = document.querySelectorAll('.color-swatch');
if (colorSwatches.length > 0) {
    colorSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            const color = parseInt(swatch.getAttribute('data-color'));
            spotLight.color.setHex(color);
            lightGizmo.material.color.setHex(color);
            colorSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
        });
    });
}

const mouse = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

function updateLightPosition(x, y) {
    mouse.x = (x / window.innerWidth) * 2 - 1;
    mouse.y = -(y / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(plane);

    if (intersects.length > 0) {
        const point = intersects[0].point;
        spotLight.position.set(point.x, 10, point.z);
        lightGizmo.position.copy(spotLight.position);
    }
}

window.addEventListener('mousemove', (event) => {
    // Only update light position if mouse look is not active
    if (!isMouseLookActive) {
        updateLightPosition(event.clientX, event.clientY);
    }
});

window.addEventListener('touchmove', (event) => {
    if (event.touches.length > 0 && !isMouseLookActive) {
        updateLightPosition(event.touches[0].clientX, event.touches[0].clientY);
    }
});

function animate() {
    requestAnimationFrame(animate);

    // Calculate FPS
    frameCount++;
    const currentTime = performance.now();
    if (currentTime >= lastTime + 1000) {
        fps = frameCount;
        frameCount = 0;
        lastTime = currentTime;
        fpsElement.textContent = `FPS: ${fps}`;
    }

    // WASD camera movement
    const direction = new THREE.Vector3();
    const right = new THREE.Vector3();
    
    // Get camera's forward and right vectors
    camera.getWorldDirection(direction);
    right.crossVectors(direction, camera.up).normalize();
    
    // Move forward/backward (W/S)
    if (keys.w) {
        camera.position.addScaledVector(direction, moveSpeed);
    }
    if (keys.s) {
        camera.position.addScaledVector(direction, -moveSpeed);
    }
    
    // Move left/right (A/D)
    if (keys.a) {
        camera.position.addScaledVector(right, -moveSpeed);
    }
    if (keys.d) {
        camera.position.addScaledVector(right, moveSpeed);
    }
    
    // Move up/down (Q/E)
    if (keys.q) {
        camera.position.y += moveSpeed;
    }
    if (keys.e) {
        camera.position.y -= moveSpeed;
    }

    if (currentObject) {
        currentObject.rotation.x += 0.005;
        currentObject.rotation.y += 0.005;
    }

    renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
