
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(
75,
window.innerWidth/window.innerHeight,
0.1,
2000
);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(50,100,50);
light.castShadow = true;
scene.add(light);

scene.add(new THREE.AmbientLight(0xffffff, 0.6));

const clouds = [];

for(let i=0;i<40;i++){
    const cloud = new THREE.Mesh(
        new THREE.SphereGeometry(10,16,16),
        new THREE.MeshStandardMaterial({color:0xffffff})
    );

    cloud.position.set(
        Math.random()*600-300,
        80 + Math.random()*40,
        Math.random()*600-300
    );

    scene.add(cloud);
    clouds.push(cloud);
}

function createIsland(x,z,color){
    const island = new THREE.Mesh(
        new THREE.BoxGeometry(30,6,30),
        new THREE.MeshStandardMaterial({color})
    );

    island.position.set(x,-3,z);
    island.receiveShadow = true;
    island.castShadow = true;
    scene.add(island);

    const bed = new THREE.Mesh(
        new THREE.BoxGeometry(4,2,6),
        new THREE.MeshStandardMaterial({color:0xff0000})
    );

    bed.position.set(x,3,z);
    scene.add(bed);
}

createIsland(0,0,0x55aa55);
createIsland(120,0,0x5555ff);
createIsland(-120,0,0xffaa00);
createIsland(0,120,0xaa55ff);
createIsland(0,-120,0x00aaaa);

const centerIsland = new THREE.Mesh(
    new THREE.BoxGeometry(80,8,80),
    new THREE.MeshStandardMaterial({color:0x888888})
);

centerIsland.position.set(0,-4,0);
scene.add(centerIsland);

camera.position.set(0,5,15);

let yaw = 0;
let pitch = 0;
let velocityY = 0;
let grounded = false;

const keys = {};
const bullets = [];
const bots = [];

document.getElementById("startBtn").onclick = () => {
    document.body.requestPointerLock();
};

document.addEventListener("keydown", e=>{
    keys[e.key.toLowerCase()] = true;
});

document.addEventListener("keyup", e=>{
    keys[e.key.toLowerCase()] = false;
});

document.addEventListener("mousemove", e=>{
    if(document.pointerLockElement === document.body){
        yaw -= e.movementX * 0.002;
        pitch -= e.movementY * 0.002;

        pitch = Math.max(-Math.PI/2, Math.min(Math.PI/2, pitch));

        camera.rotation.order = "YXZ";
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
    }
});

document.addEventListener("click", ()=>{
    if(document.pointerLockElement !== document.body) return;

    const bullet = new THREE.Mesh(
        new THREE.SphereGeometry(0.15,8,8),
        new THREE.MeshBasicMaterial({color:0xffff00})
    );

    bullet.position.copy(camera.position);

    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);

    bullet.userData.velocity = direction.multiplyScalar(2);

    scene.add(bullet);
    bullets.push(bullet);
});

document.addEventListener("contextmenu", e=>{
    e.preventDefault();

    const block = new THREE.Mesh(
        new THREE.BoxGeometry(3,3,3),
        new THREE.MeshStandardMaterial({color:0xcccccc})
    );

    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);

    block.position.copy(camera.position).add(direction.multiplyScalar(8));
    block.position.y -= 2;

    block.castShadow = true;
    block.receiveShadow = true;

    scene.add(block);
});

function createBot(x,z){
    const bot = new THREE.Mesh(
        new THREE.BoxGeometry(2,4,2),
        new THREE.MeshStandardMaterial({color:0xff4444})
    );

    bot.position.set(x,2,z);
    bot.userData.direction = Math.random()*Math.PI*2;

    scene.add(bot);
    bots.push(bot);
}

for(let i=0;i<10;i++){
    createBot(Math.random()*100-50, Math.random()*100-50);
}

function movePlayer(){
    const speed = keys["shift"] ? 0.4 : 0.2;

    const forward = new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));

    if(keys["w"]) camera.position.add(forward.clone().multiplyScalar(speed));
    if(keys["s"]) camera.position.add(forward.clone().multiplyScalar(-speed));
    if(keys["a"]) camera.position.add(right.clone().multiplyScalar(-speed));
    if(keys["d"]) camera.position.add(right.clone().multiplyScalar(speed));

    if(keys[" "] && grounded){
        velocityY = 0.25;
        grounded = false;
    }

    velocityY -= 0.01;
    camera.position.y += velocityY;

    if(camera.position.y <= 5){
        camera.position.y = 5;
        velocityY = 0;
        grounded = true;
    }
}

function updateBots(){
    bots.forEach(bot=>{
        bot.position.x += Math.sin(bot.userData.direction) * 0.08;
        bot.position.z += Math.cos(bot.userData.direction) * 0.08;

        if(Math.random() < 0.01){
            bot.userData.direction += Math.random()-0.5;
        }
    });
}

function updateBullets(){
    bullets.forEach((bullet,index)=>{
        bullet.position.add(bullet.userData.velocity);

        bots.forEach(bot=>{
            if(bullet.position.distanceTo(bot.position) < 2){
                scene.remove(bot);
            }
        });

        if(bullet.position.length() > 1000){
            scene.remove(bullet);
            bullets.splice(index,1);
        }
    });
}

function animate(){
    requestAnimationFrame(animate);

    movePlayer();
    updateBots();
    updateBullets();

    renderer.render(scene,camera);
}

animate();

window.addEventListener("resize", ()=>{
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
