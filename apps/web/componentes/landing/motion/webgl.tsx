"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Botao } from "../../botao";
import { SeloComMoldura } from "../../selo";
import { LEITE, VERSAO } from "./dados";
import { BaseLegal } from "./nota";

// Protótipo B, "Carimbo em WebGL" (Three.js): o documento do Item é uma folha em 3D; o carimbo da marca segue o
// cursor e, conforme a rolagem, desce, carimba "Confirmada" (a tinta se espalha por um shader de ruído) e sobe.
// A cena só renderiza quando visível e com DPR até 2. Sem WebGL ou com movimento reduzido: o documento em HTML,
// já confirmado.

const W = 1500;
const H = 1000;
const FOLHA = { w: 6, h: 4 };
// Onde fica o estado no desenho da folha (px) e na folha em 3D.
const ALVO_PX = { x: 1060, y: 760 };
const ALVO = {
  x: (ALVO_PX.x / W - 0.5) * FOLHA.w,
  z: (ALVO_PX.y / H - 0.5) * FOLHA.h,
};

const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

const desenharFolha = () => {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.fillStyle = css("--cor-papel");
  g.fillRect(0, 0, W, H);
  const ui = css("--fonte-ui");
  const mono = css("--fonte-mono");
  g.fillStyle = css("--cor-tinta");
  g.font = `600 64px ${ui}`;
  g.fillText(LEITE.descricao, 110, 170);
  g.fillStyle = css("--cor-grafite");
  g.font = `400 40px ${mono}`;
  g.fillText(`NCM ${LEITE.ncm}, UN`, 110, 240);
  g.fillStyle = css("--cor-tinta");
  g.fillRect(110, 320, 140, 6);
  const linhas: [string, string, string?][] = [
    ["CST e cClassTrib", `${LEITE.cst}, ${LEITE.cClassTrib}`, mono],
    ["Base legal", "LC 214/2025, art. 125"],
    ["Versão das tabelas", `${VERSAO.codigo}, ${VERSAO.data}`, mono],
    ["Origem", "Regra da tabela"],
    ["Estado", ""],
  ];
  linhas.forEach(([r, v, f], i) => {
    const y = 420 + i * 86;
    g.fillStyle = css("--cor-grafite");
    g.font = `500 36px ${ui}`;
    g.fillText(r, 110, y);
    g.fillStyle = r === "Base legal" ? css("--cor-nota") : css("--cor-tinta");
    g.font = `400 38px ${f ?? ui}`;
    g.fillText(v, 520, y);
    if (r === "Base legal") g.fillRect(520, y + 10, g.measureText(v).width, 3);
  });
  return c;
};

// A marca do carimbo: moldura dupla quadrada e "Confirmada", na cor da Confirmada.
const desenharTinta = () => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.strokeStyle = g.fillStyle = css("--cor-estado-confirmada-texto");
  g.lineWidth = 12;
  g.strokeRect(16, 16, 480, 224);
  g.lineWidth = 5;
  g.strokeRect(40, 40, 432, 176);
  g.font = `600 72px ${css("--fonte-ui")}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("Confirmada", 256, 132);
  return c;
};

const tintaVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
// A tinta se espalha do centro com borda irregular (ruído de valor), como carimbo em papel.
const tintaFrag = /* glsl */ `
  uniform sampler2D uMapa;
  uniform float uP;
  varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y);
  }
  void main() {
    vec4 t = texture2D(uMapa, vUv);
    float d = length((vUv - 0.5) * vec2(2.0, 1.0));
    float borda = uP * 1.3 - d + (n(vUv * 18.0) - 0.5) * 0.35;
    float a = t.a * smoothstep(0.0, 0.08, borda) * (0.82 + 0.18 * n(vUv * 90.0));
    gl_FragColor = vec4(t.rgb, a);
  }
`;

const passos = [
  [0, "Passe o cursor: o carimbo acompanha."],
  [0.3, "Role: a Classificação sugerida pela regra vai ser confirmada."],
  [0.55, "Confirmada por você, com data e hora."],
  [0.8, "O carimbo é ato do profissional, não da máquina."],
] as const;

export const CarimboWebgl = () => {
  const cena = useRef<HTMLElement>(null);
  const tela = useRef<HTMLDivElement>(null);
  const [semWebgl, setSemWebgl] = useState(false);
  const [passo, setPasso] = useState(0);

  useEffect(() => {
    const el = tela.current;
    const secao = cena.current;
    if (!el || !secao) return;
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setSemWebgl(true);
      return;
    }
    if (reduzir) {
      renderer.dispose();
      setSemWebgl(true);
      return;
    }
    let vivo = true;
    let visivel = true;
    let raf = 0;
    const tamanho = () => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
    };
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const s = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 9.5, 6.2);
    camera.lookAt(0, 0, 0.3);
    s.add(new THREE.HemisphereLight(0xfff6e8, 0x5b524a, 1.6));
    const sol = new THREE.DirectionalLight(0xffffff, 2.2);
    sol.position.set(-4, 10, 5);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    sol.shadow.radius = 6;
    Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
    s.add(sol);

    let folha: THREE.Mesh | undefined;
    let tinta: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | undefined;
    const uP = { value: 0 };
    document.fonts.ready.then(() => {
      if (!vivo) return;
      const tex = new THREE.CanvasTexture(desenharFolha());
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      folha = new THREE.Mesh(
        new THREE.PlaneGeometry(FOLHA.w, FOLHA.h),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }),
      );
      folha.rotation.x = -Math.PI / 2;
      folha.receiveShadow = true;
      s.add(folha);
      const texTinta = new THREE.CanvasTexture(desenharTinta());
      texTinta.colorSpace = THREE.SRGBColorSpace;
      tinta = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 0.8),
        new THREE.ShaderMaterial({
          uniforms: { uMapa: { value: texTinta }, uP },
          vertexShader: tintaVert,
          fragmentShader: tintaFrag,
          transparent: true,
          depthWrite: false,
        }),
      );
      tinta.rotation.x = -Math.PI / 2;
      tinta.position.set(ALVO.x, 0.005, ALVO.z);
      s.add(tinta);
    });

    // Carimbo: borracha (tinta da Confirmada), base em tinta e pegador em painel; o tijolo fica só na marca.
    const carimbo = new THREE.Group();
    const borracha = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.12, 0.8),
      new THREE.MeshStandardMaterial({
        color: css("--cor-estado-confirmada-texto"),
        roughness: 0.7,
      }),
    );
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.3, 0.92),
      new THREE.MeshStandardMaterial({ color: css("--cor-tinta"), roughness: 0.5 }),
    );
    base.position.y = 0.21;
    const haste = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 0.9, 32),
      new THREE.MeshStandardMaterial({ color: css("--cor-painel"), roughness: 0.6 }),
    );
    haste.position.y = 0.8;
    const pomo = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 32, 16),
      new THREE.MeshStandardMaterial({ color: css("--cor-painel"), roughness: 0.55 }),
    );
    pomo.position.y = 1.35;
    for (const m of [borracha, base, haste, pomo]) {
      m.castShadow = true;
      carimbo.add(m);
    }
    s.add(carimbo);

    const mouse = { x: 0, z: 0 };
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width - 0.5) * FOLHA.w * 0.9;
      mouse.z = ((e.clientY - r.top) / r.height - 0.5) * FOLHA.h * 0.9;
    };
    el.addEventListener("pointermove", mover);
    const obs = new IntersectionObserver(([e]) => {
      visivel = Boolean(e?.isIntersecting);
    });
    obs.observe(el);
    addEventListener("resize", tamanho);
    tamanho();

    const suave = (a: number, b: number, t: number) => {
      const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
    const pos = new THREE.Vector3(0, 2.4, 0);
    const quadro = () => {
      raf = requestAnimationFrame(quadro);
      if (!visivel) return;
      const r = secao.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      setPasso(passos.reduce((acc, [inicio], i) => (p >= inicio ? i : acc), 0));
      // Segue o cursor, vai ao alvo, desce, carimba e sobe.
      const vaiAoAlvo = suave(0.25, 0.45, p);
      const desce = suave(0.45, 0.55, p) * (1 - suave(0.62, 0.78, p));
      const alvoX = THREE.MathUtils.lerp(mouse.x, ALVO.x, vaiAoAlvo);
      const alvoZ = THREE.MathUtils.lerp(mouse.z, ALVO.z, vaiAoAlvo);
      const alvoY = THREE.MathUtils.lerp(2.4, 0.06, desce);
      pos.x += (alvoX - pos.x) * 0.12;
      pos.z += (alvoZ - pos.z) * 0.12;
      pos.y += (alvoY - pos.y) * 0.25;
      carimbo.position.copy(pos);
      carimbo.rotation.z = (alvoX - pos.x) * -0.25;
      carimbo.rotation.x = (alvoZ - pos.z) * 0.25;
      uP.value = suave(0.53, 0.66, p);
      renderer.render(s, camera);
    };
    quadro();

    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
      obs.disconnect();
      removeEventListener("resize", tamanho);
      el.removeEventListener("pointermove", mover);
      s.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
            m.dispose();
          }
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div>
      <section className="contentor flex min-h-[70svh] flex-col justify-center gap-6 py-16">
        <h1 className="texto-display max-w-[18ch]">Só você confirma. O carimbo é seu.</h1>
        <p className="max-w-[48ch] text-lg">
          A Classificação chega sugerida, com a base legal (<BaseLegal />) e a Versão das tabelas.
          Role a página para carimbar.
        </p>
      </section>

      <section
        ref={cena}
        className="relative h-[320svh] bg-estado-sugerida-fundo"
        aria-label="Demonstração do carimbo"
      >
        <div className="sticky top-0 grid h-svh grid-cols-[minmax(0,1fr)] content-center gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="contentor lg:pr-0">
            <p aria-live="polite" className="texto-titulo-pagina max-w-[22ch]">
              {passos[passo]?.[1]}
            </p>
          </div>
          {semWebgl ? (
            <div className="contentor">
              <div className="flex flex-col gap-4 bg-papel p-8">
                <p className="texto-titulo-bloco">{LEITE.descricao}</p>
                <p className="texto-codigo text-grafite">
                  NCM {LEITE.ncm}, cClassTrib {LEITE.cClassTrib}
                </p>
                <SeloComMoldura estado="confirmada" />
              </div>
            </div>
          ) : (
            <div
              ref={tela}
              aria-hidden="true"
              className="h-[60svh] w-full cursor-none lg:h-[80svh]"
            />
          )}
        </div>
      </section>

      <section className="contentor flex min-h-[60svh] flex-col items-start justify-center gap-6 py-16">
        <h2 className="texto-titulo-pagina">Fim do protótipo B.</h2>
        <p className="texto-corpo max-w-[56ch]">
          WebGL com Three.js: carimbo em 3D que segue o cursor e carimba com a rolagem, tinta por
          shader.
        </p>
        <Botao href="/prototipos/motion" variante="secundario">
          Voltar aos protótipos de motion
        </Botao>
      </section>
    </div>
  );
};
