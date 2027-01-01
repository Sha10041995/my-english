"use client";

import { useEffect, useRef, useState } from "react";
import type * as ThreeNS from "three";
import type { SceneId, ThingId } from "@/content/signal/day1";

/*
 * Low-poly 3D world built from primitives (no model downloads). Drag to look around, tap an object.
 * three.js is imported only when this component mounts, so other pages don't pay for it.
 */
type Three = typeof ThreeNS;

interface Api {
  setScene: (id: SceneId) => void;
  dispose: () => void;
}

function createWorld(T: Three, host: HTMLDivElement, onPick: (id: ThingId) => void, talking: () => boolean): Api {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = "pan-y";

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(52, 1, 0.1, 100);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const mat = (color: number, extra: ThreeNS.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
  const box = (w: number, h: number, d: number, color: number, x: number, y: number, z: number, extra?: ThreeNS.MeshStandardMaterialParameters) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color, extra));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const cyl = (rTop: number, rBottom: number, h: number, color: number, x: number, y: number, z: number, extra?: ThreeNS.MeshStandardMaterialParameters) => {
    const m = new T.Mesh(new T.CylinderGeometry(rTop, rBottom, h, 16), mat(color, extra));
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  };
  const ball = (r: number, color: number, x: number, y: number, z: number, extra?: ThreeNS.MeshStandardMaterialParameters) => {
    const m = new T.Mesh(new T.SphereGeometry(r, 20, 14), mat(color, extra));
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  };
  const thing = (id: ThingId, ...parts: ThreeNS.Object3D[]) => {
    const g = new T.Group();
    g.add(...parts);
    g.userData.thing = id;
    return g;
  };

  const water = (x: number, y: number, z: number) =>
    thing("water", cyl(0.13, 0.11, 0.42, 0x6fd3ff, x, y + 0.21, z, { transparent: true, opacity: 0.8 }), cyl(0.06, 0.06, 0.1, 0x2563eb, x, y + 0.47, z));
  const bread = (x: number, y: number, z: number) => {
    const loaf = ball(0.24, 0xd99a4e, x, y + 0.13, z);
    loaf.scale.set(1.4, 0.65, 0.85);
    return thing("bread", loaf);
  };

  // Bee: the companion robot
  const bee = new T.Group();
  const eyeMat = { emissive: 0x7ef0c9, emissiveIntensity: 1.2 };
  bee.add(ball(0.34, 0xffc83d, 0, 0, 0), box(0.44, 0.2, 0.1, 0x141b30, 0, 0.04, 0.29), ball(0.045, 0x7ef0c9, -0.1, 0.05, 0.36, eyeMat), ball(0.045, 0x7ef0c9, 0.1, 0.05, 0.36, eyeMat), cyl(0.015, 0.015, 0.2, 0x141b30, 0, 0.42, 0), ball(0.055, 0xff5a7a, 0, 0.54, 0, { emissive: 0xff5a7a, emissiveIntensity: 0.8 }));
  const wings = [-1, 1].map((side) => {
    const w = ball(0.2, 0xffffff, side * 0.42, 0.06, -0.08, { transparent: true, opacity: 0.65 });
    w.scale.set(1, 0.18, 0.55);
    bee.add(w);
    return w;
  });
  bee.position.set(-1.5, 2.1, 0.4);

  let world = new T.Group();

  function build(id: SceneId) {
    scene.remove(world);
    world.traverse((o) => {
      const m = o as ThreeNS.Mesh;
      if (m.isMesh && !bee.getObjectById(m.id)) {
        m.geometry.dispose();
        (m.material as ThreeNS.Material).dispose();
      }
    });
    world = new T.Group();
    const night = id === "night";
    const cafe = id === "cafe";
    scene.background = new T.Color(night ? 0x080b18 : cafe ? 0x2b1b2e : 0x1b2440);

    world.add(new T.HemisphereLight(night ? 0x44558f : 0xffffff, 0x2a2035, night ? 0.9 : 1.6));
    const sun = new T.DirectionalLight(night ? 0x8fa2ff : 0xfff1d6, night ? 0.6 : 1.5);
    sun.position.set(3, 5, 4);
    sun.castShadow = true;
    world.add(sun);

    world.add(box(9, 0.2, 7, cafe ? 0x9c6b4a : 0x8a6a52, 0, -0.1, 0));
    world.add(box(9, 4.4, 0.2, cafe ? 0xc9655a : 0x5b6aa8, 0, 2.2, -3.2));
    world.add(box(0.2, 4.4, 7, cafe ? 0xb5524c : 0x4c5a94, -4.5, 2.2, 0));

    // window with a little city behind it
    const skyColor = night ? 0x101a44 : 0x9fd8ff;
    const win = thing("window", box(2.1, 1.5, 0.08, 0xf3ead8, 1.5, 2.45, -3.08), box(1.9, 1.3, 0.1, skyColor, 1.5, 2.45, -3.07, { emissive: skyColor, emissiveIntensity: 0.5 }));
    [0.5, 0.9, 0.65, 1.0].forEach((h, i) => win.add(box(0.32, h, 0.12, 0x28355f, 0.85 + i * 0.43, 1.8 + h / 2, -3.03)));
    win.add(box(0.06, 1.3, 0.14, 0xf3ead8, 1.5, 2.45, -3.0));
    world.add(win);

    if (cafe) {
      world.add(box(4.6, 1.1, 0.9, 0x5a3525, 0.3, 0.55, -0.9), box(4.8, 0.12, 1.1, 0xe8c28f, 0.3, 1.16, -0.9));
      // barista
      world.add(cyl(0.34, 0.5, 1.5, 0x2f8f6b, -0.6, 0.9, -2.1), ball(0.34, 0xf0c3a0, -0.6, 1.98, -2.1), ball(0.37, 0x3b1f12, -0.6, 2.08, -2.18));
      world.add(ball(0.04, 0x141b30, -0.72, 2.0, -1.77), ball(0.04, 0x141b30, -0.48, 2.0, -1.77));
      world.add(thing("coffee", cyl(0.18, 0.14, 0.3, 0xffffff, -0.9, 1.37, -0.75), cyl(0.15, 0.15, 0.02, 0x4a2a12, -0.9, 1.525, -0.75)));
      world.add(bread(0.35, 1.22, -0.75), water(1.6, 1.22, -0.75));
      // the stranger
      world.add(cyl(0.3, 0.46, 1.6, 0x39404f, 2.9, 0.8, 0.2), ball(0.3, 0xd8a47f, 2.9, 1.86, 0.2), cyl(0.44, 0.44, 0.06, 0x111111, 2.9, 2.1, 0.2), cyl(0.24, 0.28, 0.3, 0x111111, 2.9, 2.26, 0.2));
      for (const x of [-2, 0, 2]) world.add(ball(0.12, 0xffd86b, x, 3.5, -1, { emissive: 0xffb02e, emissiveIntensity: 1.5 }));
    } else {
      world.add(thing("bed", box(1.7, 0.4, 2.7, 0x6b4a36, -3.1, 0.25, -1.5), box(1.6, 0.25, 2.55, 0xe9e4f5, -3.1, 0.55, -1.5), box(1.62, 0.12, 1.5, 0x7b5cd6, -3.1, 0.72, -0.95), box(1.1, 0.22, 0.55, 0xffffff, -3.1, 0.78, -2.45)));
      world.add(thing("door", box(1.25, 2.6, 0.12, 0x7a4b2c, 3.4, 1.3, -3.05), box(1.0, 0.9, 0.04, 0x8d5a36, 3.4, 1.9, -2.97), box(1.0, 0.9, 0.04, 0x8d5a36, 3.4, 0.75, -2.97), ball(0.08, 0xffd86b, 2.95, 1.3, -2.93)));
      const table = thing("table", box(2.9, 0.12, 1.25, 0xb9834f, 0.35, 0.95, -0.4));
      for (const x of [-0.95, 1.65]) for (const z of [-0.9, 0.1]) table.add(box(0.12, 0.95, 0.12, 0x8a5c36, x, 0.48, z));
      world.add(table, water(-0.75, 1.01, -0.55), bread(-0.15, 1.01, -0.2));
      world.add(thing("book", box(0.5, 0.1, 0.66, 0xc0392b, 0.55, 1.07, -0.35), box(0.46, 0.06, 0.62, 0xfff8e7, 0.57, 1.07, -0.33)));
      world.add(thing("phone", box(0.28, 0.06, 0.52, 0x0d1120, 1.15, 1.05, -0.3), box(0.22, 0.02, 0.42, 0x7ef0c9, 1.15, 1.09, -0.3, { emissive: 0x2fae8b, emissiveIntensity: 0.9 })));
      const ring = new T.Mesh(new T.TorusGeometry(0.11, 0.035, 8, 20), mat(0xffd23f, { metalness: 0.5, roughness: 0.35 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(1.55, 1.06, -0.65);
      world.add(thing("key", ring, box(0.34, 0.05, 0.07, 0xffd23f, 1.77, 1.05, -0.65), box(0.06, 0.05, 0.14, 0xffd23f, 1.9, 1.05, -0.6)));
      if (night) {
        const lamp = new T.PointLight(0xffb866, 14, 8);
        lamp.position.set(0.3, 2.6, 0.4);
        world.add(lamp);
      }
    }
    world.add(bee);
    scene.add(world);
  }

  let yaw = 0;
  let down: { x: number; y: number; yaw: number; moved: boolean } | null = null;
  const ray = new T.Raycaster();
  const popped = new Map<ThreeNS.Object3D, number>();

  const el = renderer.domElement;
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, yaw, moved: false };
  };
  const onMove = (e: PointerEvent) => {
    if (!down) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
    yaw = Math.max(-0.55, Math.min(0.55, down.yaw - (e.clientX - down.x) * 0.004));
  };
  const onUp = (e: PointerEvent) => {
    const tap = down && !down.moved;
    down = null;
    if (!tap) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    // small objects get priority over the big furniture they sit on
    const hits: ThreeNS.Object3D[] = [];
    for (const h of ray.intersectObjects(world.children, true)) {
      let o: ThreeNS.Object3D | null = h.object;
      while (o && !o.userData.thing) o = o.parent;
      if (o) hits.push(o);
    }
    const hit = hits.find((o) => o.userData.thing !== "table") ?? hits[0];
    if (hit) {
      popped.set(hit, performance.now());
      onPick(hit.userData.thing as ThingId);
    }
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  const resize = () => {
    const w = host.clientWidth || 320;
    const h = Math.round(Math.min(w * 0.75, 420));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // pull back on narrow screens so nothing is cut off
    camera.fov = w < 520 ? 62 : 52;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  let frame = 0;
  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    const t = time / 1000;
    camera.position.set(Math.sin(yaw) * 6.4, 3.5, Math.cos(yaw) * 6.4);
    camera.lookAt(0, 1.25, -1);
    if (!still) {
      bee.position.y = 2.1 + Math.sin(t * 2.2) * 0.12;
      bee.rotation.y = 0.35 + Math.sin(t * 0.8) * 0.25;
      wings.forEach((w, i) => (w.rotation.z = Math.sin(t * 30) * (i ? -0.5 : 0.5)));
      bee.scale.setScalar(talking() ? 1 + Math.abs(Math.sin(t * 12)) * 0.08 : 1);
    }
    for (const [o, at] of popped) {
      const p = (time - at) / 450;
      // bounce the whole group around its own spot (children carry the positions)
      o.position.y = p < 1 ? Math.sin(p * Math.PI) * 0.22 : 0;
      if (p >= 1) popped.delete(o);
    }
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(tick);

  return {
    setScene: build,
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
      el.remove();
    },
  };
}

export function Scene3D({ scene, onPick, talking, label }: { scene: SceneId; onPick: (id: ThingId) => void; talking: boolean; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const pick = useRef(onPick);
  const speaking = useRef(talking);
  const wanted = useRef(scene);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    pick.current = onPick;
    speaking.current = talking;
  });

  useEffect(() => {
    wanted.current = scene;
    api.current?.setScene(scene);
  }, [scene]);

  useEffect(() => {
    let gone = false;
    import("three")
      .then((T) => {
        if (gone || !host.current) return;
        api.current = createWorld(T, host.current, (id) => pick.current(id), () => speaking.current);
        api.current.setScene(wanted.current);
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      api.current?.dispose();
      api.current = null;
    };
  }, []);

  return (
    <div ref={host} role="img" aria-label={label} className="w-full overflow-hidden bg-[#1b2440]">
      {failed && <p className="p-6 text-center text-sm text-white">3D bu qurilmada ishlamadi — pastdagi tugmalardan foydalaning.</p>}
    </div>
  );
}
