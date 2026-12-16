"use client";
import { useEffect, useRef } from "react";
export default function Scene() {
  const ref = useRef(null);
  useEffect(() => {
    let stopped = false,
      cleanup;
    const el = ref.current;
    async function draw() {
      const T = await import("three");
      const { RoundedBoxGeometry } =
        await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
      if (stopped) return;
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      el.appendChild(renderer.domElement);
      const scene = new T.Scene(),
        camera = new T.OrthographicCamera(-4, 4, 2.5, -2.5, 0.1, 50);
      camera.position.z = 10;
      const model = new T.Group();
      scene.add(model);
      function add(g, color, parent = model, metalness = 0.16) {
        const m = new T.Mesh(
          g,
          new T.MeshStandardMaterial({
            color,
            metalness,
            roughness: 0.28,
            side: T.DoubleSide,
          }),
        );
        parent.add(m);
        return m;
      }
      add(new RoundedBoxGeometry(3.25, 2.05, 0.39, 6, 0.18), 0xd3baff);
      const flap = new T.Shape();
      flap.moveTo(-1.55, 0.85);
      flap.lineTo(0, -0.29);
      flap.lineTo(1.55, 0.85);
      flap.lineTo(1.48, 0.95);
      flap.lineTo(-1.48, 0.95);
      flap.closePath();
      const lid = add(
        new T.ExtrudeGeometry(flap, {
          depth: 0.07,
          bevelSegments: 4,
          bevelThickness: 0.045,
          bevelSize: 0.055,
        }),
        0xf5eaff,
      );
      lid.position.z = 0.21;
      for (const side of [-1, 1]) {
        const edge = add(new T.CapsuleGeometry(0.023, 1.34, 5, 12), 0x8061d1);
        edge.position.set(side * 0.995, -0.495, 0.202);
        edge.rotation.z = side * 0.9;
      }
      const ring = add(
        new T.TorusGeometry(2.77, 0.025, 10, 128),
        0x9067ec,
        scene,
      );
      ring.rotation.x = 1.23;
      ring.rotation.y = -0.34;
      const orbit = new T.Group();
      scene.add(orbit);
      orbit.rotation.copy(ring.rotation);
      const planet = add(new T.SphereGeometry(0.2, 32, 24), 0xff8f59, orbit);
      const bead = add(new T.SphereGeometry(0.29, 32, 24), 0x7644eb, scene);
      bead.position.set(1.94, 1.27, 1);
      for (const [x, y] of [
        [-2, 1.15],
        [1.95, -1.36],
        [-2.9, -0.57],
      ]) {
        const sparkle = add(new T.OctahedronGeometry(0.15), 0x9675f7, scene);
        sparkle.position.set(x, y, 1);
        sparkle.scale.y = 1.7;
      }
      scene.add(new T.HemisphereLight(0xfffaff, 0xa999f8, 2));
      const light = new T.DirectionalLight(0xfffaff, 2.5);
      light.position.set(-4, 6, 5);
      scene.add(light);
      const reduce = matchMedia("(prefers-reduced-motion: reduce)");
      let frame;
      function paint(t = 0) {
        const a = reduce.matches ? 0 : t * 0.001;
        model.rotation.set(
          0.18 + 0.08 * Math.sin(a),
          -0.4 + 0.14 * Math.sin(a * 0.7),
          -0.18,
        );
        model.position.y = 0.12 * Math.sin(a * 1.4);
        planet.position.set(
          2.77 * Math.cos(a * 0.54 + 3.6),
          2.77 * Math.sin(a * 0.54 + 3.6),
          0,
        );
        renderer.render(scene, camera);
      }
      function loop(t) {
        paint(t);
        frame = requestAnimationFrame(loop);
      }
      function reset() {
        cancelAnimationFrame(frame);
        paint();
        if (!reduce.matches && !document.hidden)
          frame = requestAnimationFrame(loop);
      }
      const obs = new ResizeObserver(() => {
        const w = el.clientWidth,
          h = el.clientHeight;
        if (!w || !h) return;
        const r = w / h;
        camera.right = Math.max(3.35, r * 2.24);
        camera.left = -camera.right;
        camera.top = camera.right / r;
        camera.bottom = -camera.top;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        paint();
      });
      obs.observe(el);
      reduce.addEventListener("change", reset);
      document.addEventListener("visibilitychange", reset);
      reset();
      el.classList.add("ready");
      cleanup = () => {
        cancelAnimationFrame(frame);
        obs.disconnect();
        reduce.removeEventListener("change", reset);
        document.removeEventListener("visibilitychange", reset);
        scene.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        renderer.dispose();
        renderer.domElement.remove();
        el.classList.remove("ready");
      };
    }
    draw().catch(() => {});
    return () => {
      stopped = true;
      cleanup?.();
    };
  }, []);
  return (
    <div ref={ref} className="art" aria-hidden="true">
      <span>✉</span>
    </div>
  );
}
