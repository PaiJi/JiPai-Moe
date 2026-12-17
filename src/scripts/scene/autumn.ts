let stores = 0;

interface Cone {
  el: SVGElement;
  source?: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
}

interface Pine {
  crown: HTMLElement;
  angle: number;
  spin: number;
}

export function mountAutumn(root: HTMLElement, openGrove: (animate: boolean) => Animation | undefined) {
  const bed = root.querySelector<HTMLElement>("[data-autumn]")!;
  const branches = bed.querySelector<HTMLTemplateElement>("[data-branches]")!.content;
  const controls = new AbortController();
  const { signal } = controls;
  const pines: Pine[] = [];
  const squirrel = bed.querySelector<HTMLButtonElement>("[data-squirrel]")!;
  const pantry = [...bed.querySelectorAll<HTMLElement>(".pantry i")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const cones: Cone[] = [];
  let width = bed.clientWidth;
  let size = squirrel.offsetWidth;
  let home = width - size * 1.55;
  let position = home;
  let target: Cone | undefined;
  let carrying = false;
  let pickupTime = 0;
  let frame = 0, last = 0, searchTimer = 0;

  function showStores() {
    pantry.forEach((el, i) => { el.style.visibility = i < stores ? "visible" : "hidden"; });
  }

  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  // 松鼠等松果停稳再出发，每趟只捡最近的一颗，途中不会被新落下的松果打断。
  function search(delay: number) {
    if (target || searchTimer) return;
    searchTimer = window.setTimeout(() => {
      searchTimer = 0;
      target = cones.filter(c => !c.y && !c.vx).sort((a, b) => b.x - a.x)[0];
      if (target) wake();
    }, delay);
  }

  function moveSquirrel(dt: number) {
    let hop = 0;
    if (target) {
      const destination = carrying ? home : target.x + size * 0.3;
      const dx = destination - position;
      const stride = dt * (160 + width * 0.22) / (1 + stores * 0.04);
      if (pickupTime > 0 && !reduce.matches) {
        pickupTime -= dt;
      } else if (Math.abs(dx) > stride && !reduce.matches) {
        position += Math.sign(dx) * stride;
        hop = 5 * Math.abs(Math.sin(position / 18));
      } else if (!carrying) {
        position = destination;
        cones.splice(cones.indexOf(target), 1);
        target.el.style.transform = "";
        squirrel.append(target.el);
        carrying = true;
        pickupTime = reduce.matches ? 0 : 0.24;
      } else {
        position = home;
        if (target.source) target.source.append(target.el);
        else target.el.remove();
        target = undefined;
        carrying = false;
        stores = Math.min(pantry.length, stores + 1);
        showStores();
        if (cones.length) search(550);
      }
    }
    const facing = carrying && pickupTime <= 0 ? -1 : 1;
    const sx = Math.round((position - size / 2) / 2) * 2;
    const sy = -Math.round(hop / 2) * 2;
    squirrel.style.transform = `translate(${sx}px, ${sy}px) scaleX(${facing})`;
  }

  function paintCone(c: Cone) {
    const cx = Math.round(c.x / 2) * 2 - 6;
    const cy = -Math.round(c.y / 2) * 2;
    const snapAngle = Math.round(c.angle / 90) * 90;
    c.el.style.transform = `translate(${cx}px, ${cy}px) rotate(${snapAngle}deg)`;
  }

  function step(now: number) {
    frame = 0;
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    // 树干绕根部回弹，连续摇动会叠加已有角速度。
    let moving = false;
    for (const pine of pines) {
      if (!pine.spin && !pine.angle) continue;
      pine.spin += (-320 * pine.angle - 11 * pine.spin) * dt;
      pine.angle += pine.spin * dt;
      if (reduce.matches || (Math.abs(pine.angle) < 0.1 && Math.abs(pine.spin) < 1)) {
        pine.angle = pine.spin = 0;
      } else moving = true;
      pine.crown.style.transform = `translateX(${Math.round(pine.angle / 2) * 2}px)`;
    }
    for (const c of cones) {
      if (!c.y && !c.vx) continue;
      c.vy -= 650 * dt;
      c.y += c.vy * dt;
      c.x += c.vx * dt;
      c.angle += c.vx * dt * 5;
      if (c.y <= 0) {
        c.y = 0;
        c.vy = Math.abs(c.vy) > 55 ? -c.vy * 0.36 : 0;
        c.vx *= 0.55;
      }
      if (c.x < 10 || c.x > home - size) {
        c.x = Math.max(10, Math.min(home - size, c.x));
        c.vx *= -0.4;
      }
      if (reduce.matches || (!c.y && !c.vy && Math.abs(c.vx) < 10)) {
        c.y = c.vx = c.vy = 0;
        search(650);
      } else moving = true;
      paintCone(c);
    }
    moveSquirrel(dt);
    if (moving || target) frame = requestAnimationFrame(step);
  }

  function shake(pine: Pine, direction: number) {
    if (!pine.crown.offsetWidth) return;
    pine.spin = Math.max(-210, Math.min(210, pine.spin + direction * 155));
    const el = pine.crown.querySelector<SVGElement>(".pinecone");
    if (el) {
      const branch = el.getBoundingClientRect();
      const bounds = bed.getBoundingClientRect();
      const cone = {
        el, source: pine.crown, x: branch.left + branch.width / 2 - bounds.left,
        y: bounds.bottom - branch.bottom - 2,
        vx: direction * (85 + Math.random() * 65), vy: 25, angle: pine.angle,
      };
      if (reduce.matches) {
        cone.x = Math.max(10, Math.min(home - size, cone.x + direction * 30));
        cone.y = cone.vx = cone.vy = 0;
        search(650);
      }
      bed.append(el);
      cones.push(cone);
      paintCone(cone);
    }
    wake();
  }

  for (const tree of root.querySelectorAll<HTMLButtonElement>("[data-pine-tree]")) {
    const crown = tree.querySelector<HTMLElement>(".pine")!;
    crown.append(branches.cloneNode(true));
    const pine = { crown, angle: 0, spin: 0 };
    pines.push(pine);

    // 每棵树单独回弹，同一次拖动中每次反向都能再摇落一颗。
    let startX = 0, direction = 0;
    tree.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      tree.setPointerCapture(e.pointerId);
      startX = e.clientX;
      direction = 0;
    }, { signal });
    tree.addEventListener("pointermove", e => {
      if (!e.isPrimary || !tree.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - startX;
      if (direction && Math.sign(dx) === direction) startX = e.clientX;
      else if (Math.abs(dx) >= 12) {
        startX = e.clientX;
        direction = Math.sign(dx);
        openGrove(true);
        shake(pine, direction);
      }
    }, { signal });
    tree.addEventListener("click", e => {
      if (direction && e.detail) return;
      // 首次轻点等镜头对准树冠再落果，拖动则始终即时响应。
      const pan = openGrove(!!e.detail);
      const drop = () => shake(pine, 1);
      if (pan) pan.addEventListener("finish", drop, { once: true, signal });
      else drop();
    }, { signal });
  }

  // 第一颗松果已经落在地上，让访客先看到松鼠自己觅食。
  const firstCone = branches.firstElementChild!.cloneNode(true) as SVGElement;
  bed.append(firstCone);
  cones.push({ el: firstCone, x: width * 0.56, y: 0, vx: 0, vy: 0, angle: 55 });
  paintCone(cones[0]);
  showStores();
  moveSquirrel(0);
  search(1400);

  const observer = new ResizeObserver(() => {
    const next = bed.clientWidth;
    if (!next || next === width) return;
    for (const c of cones) {
      c.x *= next / width;
      paintCone(c);
    }
    position *= next / width;
    width = next;
    size = squirrel.offsetWidth;
    home = width - size * 1.55;
    if (!target) position = home;
    wake();
  });
  observer.observe(bed);
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(searchTimer);
    observer.disconnect();
    controls.abort();
    for (const { crown } of pines) {
      crown.style.transform = "";
      crown.querySelectorAll(".pinecone").forEach(el => el.remove());
    }
  };
}
