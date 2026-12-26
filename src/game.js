(function () {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const WIDTH = 960;
  const HEIGHT = 500;
  const GROUND_Y = 418;
  const BEST_KEY = "gintama_yorozuya_best_v1";
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = WIDTH * dpr;
  canvas.height = HEIGHT * dpr;

  // HUD & UI 元素
  const hudHp = document.getElementById("hud-hp");
  const hudSugarPct = document.getElementById("hud-sugar-pct");
  const hudSugarFill = document.getElementById("hud-sugar-fill");
  const hudScore = document.getElementById("hud-score");
  const hudBest = document.getElementById("hud-best");
  const tsukkomiText = document.getElementById("tsukkomi-text");
  const comboBadge = document.getElementById("combo-badge");

  const overlayStart = document.getElementById("overlay-start");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayGameOver = document.getElementById("overlay-gameover");

  const btnSound = document.getElementById("btn-sound");
  const btnPause = document.getElementById("btn-pause");
  const btnStart = document.getElementById("btn-start");
  const btnResume = document.getElementById("btn-resume");
  const btnBackMenu = document.getElementById("btn-back-menu");
  const btnRetry = document.getElementById("btn-retry");
  const btnChangeChar = document.getElementById("btn-change-char");

  const ctrlJump = document.getElementById("ctrl-jump");
  const ctrlSlide = document.getElementById("ctrl-slide");
  const ctrlSlash = document.getElementById("ctrl-slash");
  const ctrlSugar = document.getElementById("ctrl-sugar");

  const resScore = document.getElementById("res-score");
  const resDist = document.getElementById("res-dist");
  const resDefused = document.getElementById("res-defused");
  const resBest = document.getElementById("res-best");
  const gameoverQuote = document.getElementById("gameover-quote");

  const CHAR_TRAITS = {
    gintoki: {
      name: "坂田银时",
      jumpForce: -670,
      sugarMult: 1.2,
      sugarDuration: 8.5,
      scoreMult: 1.0,
      slashReach: 72,
      bombBonus: 80,
      startLine: "「甜食可是武士的灵魂！为了草莓牛奶冲啊！」",
      deathLine: "「阿银我的腰……定春你别踩我头上啊喂！」"
    },
    kagura: {
      name: "神乐",
      jumpForce: -730,
      sugarMult: 1.0,
      sugarDuration: 7.0,
      scoreMult: 1.0,
      slashReach: 76,
      bombBonus: 90,
      startLine: "「醋昆布管够的话，区区天人一脚踢飞阿鲁！」",
      deathLine: "「好饿阿鲁……没有醋昆布跑不动了阿鲁……」"
    },
    shinpachi: {
      name: "志村新八",
      jumpForce: -670,
      sugarMult: 1.0,
      sugarDuration: 7.0,
      scoreMult: 1.25,
      slashReach: 70,
      bombBonus: 80,
      startLine: "「喂！为什么连吐槽役也要出门卖命赚房租啊！？」",
      deathLine: "「救命！本体……我的眼镜掉在路面上了啊！！」"
    },
    katsura: {
      name: "桂小太郎",
      jumpForce: -685,
      sugarMult: 1.05,
      sugarDuration: 7.5,
      scoreMult: 1.1,
      slashReach: 94,
      bombBonus: 150,
      startLine: "「不是假发，是桂！黎明就在江户的彼端！」",
      deathLine: "「可恶……不是被打飞，这只是战略性转进……不是假发，是桂！」"
    }
  };

  const ELIZABETH_SIGNS = [
    "经费不足",
    "不是假发",
    "作者摸鱼",
    "快交房租",
    "本周休刊",
    "求加鸡腿"
  ];

  const RANDOM_QUOTES = [
    "「所谓人生，就是一场不断拖欠房租的马拉松。」",
    "「注意！阿妙姐的黑暗煎蛋不能用洞爷湖硬劈！」",
    "「看到桂的圆形炸弹或 JUST WE，果断挥刀反击！」",
    "「这个雪雕的完成度真是太高了吧喂！」",
    "「只要集满 100% 糖分，按 E 就能开启主角光环！」",
    "「土方的蛋黄酱虽然看起来很腻，但分真的挺高！」"
  ];

  let selectedChar = "gintoki";
  let bestScore = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
  hudBest.textContent = bestScore;

  let gameState = "menu"; // menu | playing | paused | gameover
  let animTime = 0;
  let lastTs = 0;

  let state = null;

  function resetRun() {
    const trait = CHAR_TRAITS[selectedChar];
    state = {
      charId: selectedChar,
      score: 0,
      distance: 0,
      speed: 375,
      scrollX: 0,
      hp: 3,
      maxHp: 3,
      sugar: 0,
      sugarRushTimer: 0,
      invulnTimer: 0,
      combo: 0,
      comboTimer: 0,
      defusedCount: 0,
      rentTimer: 26, // 距离下一次登势婆婆催租事件
      rentRushTimer: 0,
      spawnObsTimer: 1.2,
      spawnItemTimer: 0.9,
      quoteTimer: 7.0,
      player: {
        x: 130,
        y: GROUND_Y - 76,
        w: 44,
        h: 76,
        vy: 0,
        jumpsLeft: 2,
        onGround: true,
        wasOnGround: true,
        sliding: false,
        slideTimer: 0,
        slashTimer: 0,
        slashCooldown: 0,
        runPhase: 0,
        squashX: 1,
        squashY: 1,
        flipAngle: 0,
        dustTimer: 0,
        trail: [],
        trailTimer: 0
      },
      obstacles: [],
      items: [],
      particles: [],
      popups: []
    };
    setTsukkomi(trait.startLine);
    updateHud();
  }

  function setTsukkomi(msg) {
    tsukkomiText.textContent = msg;
  }

  function addPopup(x, y, text, color = "#ffd166") {
    state.popups.push({ x, y, text, color, life: 0.95, vy: -55 });
  }

  function addBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 80 + Math.random() * 190;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        r: 3 + Math.random() * 4,
        color,
        life: 0.5 + Math.random() * 0.35
      });
    }
  }

  function updateHud() {
    if (!state) return;
    let hearts = "";
    for (let i = 0; i < state.maxHp; i++) {
      hearts += i < state.hp ? "❤️" : "🖤";
    }
    hudHp.textContent = hearts;

    const pct = Math.min(100, Math.floor(state.sugar));
    hudSugarPct.textContent = state.sugarRushTimer > 0 ? "暴走中!" : `${pct}%`;
    hudSugarFill.style.width = `${state.sugarRushTimer > 0 ? 100 : pct}%`;
    hudSugarFill.classList.toggle("full", pct >= 100 || state.sugarRushTimer > 0);
    ctrlSugar.disabled = !(pct >= 100 && state.sugarRushTimer <= 0 && gameState === "playing");

    hudScore.textContent = Math.floor(state.score);
    if (Math.floor(state.score) > bestScore) {
      bestScore = Math.floor(state.score);
      hudBest.textContent = bestScore;
    }

    if (state.combo >= 2) {
      comboBadge.classList.remove("hidden");
      comboBadge.textContent = `COMBO x${state.combo}`;
    } else {
      comboBadge.classList.add("hidden");
    }
  }

  // 动作控制
  function doJump() {
    if (gameState !== "playing") return;
    const p = state.player;
    const trait = CHAR_TRAITS[state.charId];
    if (p.jumpsLeft > 0) {
      const isDouble = !p.onGround;
      p.vy = isDouble ? trait.jumpForce * 0.92 : trait.jumpForce;
      p.onGround = false;
      p.sliding = false;
      p.slideTimer = 0;
      p.jumpsLeft -= 1;
      p.squashX = 0.84;
      p.squashY = 1.18;
      if (isDouble) {
        p.flipAngle = 0.01;
        addBurst(p.x + p.w / 2, p.y + p.h * 0.75, "#a8dadc", 10);
      } else {
        addBurst(p.x + p.w / 2, p.y + p.h, "#ffffff", 6);
      }
      GintamaAudio.jump(isDouble);
    }
  }

  function doSlide(active) {
    if (gameState !== "playing") return;
    const p = state.player;
    if (active) {
      if (!p.onGround) {
        p.vy = Math.max(p.vy, 720);
      }
      if (!p.sliding) {
        p.squashX = 1.15;
        p.squashY = 0.85;
        addBurst(p.x + 8, p.y + p.h, "#d8cbb8", 5);
        GintamaAudio.slide();
      }
      p.sliding = true;
      p.slideTimer = 0.55;
    }
  }

  function doSlash() {
    if (gameState !== "playing") return;
    const p = state.player;
    if (p.slashCooldown > 0) return;
    p.slashTimer = 0.24;
    p.slashCooldown = 0.34;
    p.squashX = 1.12;
    p.squashY = 0.92;
    GintamaAudio.slash();

    if (state.charId === "katsura" && Math.random() < 0.35) {
      setTsukkomi("桂：「不是假发，是桂！看剑！」");
    }
  }

  function triggerSugarRush(fromJumpBook = false) {
    if (gameState !== "playing") return;
    if (!fromJumpBook && state.sugar < 100) return;
    const trait = CHAR_TRAITS[state.charId];
    state.sugar = 0;
    state.sugarRushTimer = trait.sugarDuration;
    GintamaAudio.sugarRush();
    addBurst(state.player.x + 22, state.player.y + 38, "#ffbe0b", 18);
    setTsukkomi(
      fromJumpBook
        ? "「《周刊少年 Jump》入手！主角光环全开，把阻挡的障碍全劈飞吧！」"
        : `${trait.name}：「糖分补充完毕！现在谁也挡不住老子！」`
    );
    updateHud();
  }

  function spawnObstacle() {
    const roll = Math.random();
    let obs = null;
    const startX = WIDTH + 60;

    if (roll < 0.22) {
      // 阿妙的黑暗物质煎蛋（不可劈）
      obs = {
        type: "dark_egg",
        x: startX,
        y: GROUND_Y - 44,
        w: 58,
        h: 44,
        slashable: false,
        vxExtra: 0
      };
    } else if (roll < 0.44) {
      // 桂的圆形炸弹（可挥刀劈飞！）
      obs = {
        type: "katsura_bomb",
        x: startX,
        y: GROUND_Y - 48,
        w: 48,
        h: 48,
        slashable: true,
        vxExtra: 55
      };
    } else if (roll < 0.62) {
      // JUST WE（可挥刀劈飞！）
      obs = {
        type: "just_we",
        x: startX,
        y: GROUND_Y - 54,
        w: 44,
        h: 54,
        slashable: true,
        vxExtra: 20
      };
    } else if (roll < 0.78) {
      // 伊丽莎白举牌路障
      const signText = ELIZABETH_SIGNS[Math.floor(Math.random() * ELIZABETH_SIGNS.length)];
      obs = {
        type: "elizabeth",
        x: startX,
        y: GROUND_Y - 68,
        w: 60,
        h: 68,
        slashable: false,
        signText,
        vxExtra: 0
      };
    } else if (roll < 0.90) {
      // 定春扑咬（高跳跃过）
      obs = {
        type: "sadaharu",
        x: startX,
        y: GROUND_Y - 64,
        w: 68,
        h: 64,
        slashable: false,
        vxExtra: 95
      };
    } else {
      // 冲田总悟的空中炮弹（低头滑铲或劈飞）
      obs = {
        type: "okita_rocket",
        x: startX,
        y: GROUND_Y - 96,
        w: 60,
        h: 32,
        slashable: true,
        vxExtra: 145
      };
    }
    state.obstacles.push(obs);
  }

  function spawnItem() {
    const startX = WIDTH + 40;
    let laneY = Math.random() < 0.5 ? GROUND_Y - 48 : GROUND_Y - 138;
    const nearObs = state.obstacles.some((o) => o.x > WIDTH - 140);
    if (nearObs && laneY > GROUND_Y - 90) {
      laneY = GROUND_Y - 146;
    }
    const r = Math.random();
    let type = "coin";
    let w = 28;
    let h = 28;

    if (r < 0.14) {
      type = "strawberry_milk";
      w = 30;
      h = 34;
    } else if (r < 0.22) {
      type = "jump";
      w = 32;
      h = 36;
    } else if (r < 0.34) {
      type = "mayo";
      w = 28;
      h = 34;
    }

    state.items.push({ type, x: startX, y: laneY, w, h });
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function update(dt) {
    if (gameState !== "playing") return;

    const trait = CHAR_TRAITS[state.charId];
    const p = state.player;

    // 速度与阶段事件
    const baseTargetSpeed = 380 + Math.min(280, state.distance * 0.28);
    let speedMult = 1.0;
    if (state.sugarRushTimer > 0) speedMult = 1.48;
    else if (state.rentRushTimer > 0) speedMult = 1.24;

    state.speed = baseTargetSpeed * speedMult;
    state.scrollX += state.speed * dt;
    state.distance += (state.speed * dt) / 42;

    const distPoints = (state.speed * dt) * 0.055 * (state.rentRushTimer > 0 ? 2 : 1) * trait.scoreMult;
    state.score += distPoints;

    // 计时器更新
    if (state.sugarRushTimer > 0) state.sugarRushTimer = Math.max(0, state.sugarRushTimer - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (p.slashTimer > 0) p.slashTimer = Math.max(0, p.slashTimer - dt);
    if (p.slashCooldown > 0) p.slashCooldown = Math.max(0, p.slashCooldown - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // 登势婆婆催房租周期事件
    if (state.rentRushTimer > 0) {
      state.rentRushTimer -= dt;
      if (state.rentRushTimer <= 0) {
        state.score += 350;
        addPopup(p.x + 20, p.y - 20, "成功甩掉登势婆婆 +350!", "#80ed99");
        setTsukkomi("「呼……总算把房租拖到下个月了，千万别让她看见我买了 Jump！」");
        state.rentTimer = 25 + Math.random() * 8;
      }
    } else {
      state.rentTimer -= dt;
      if (state.rentTimer <= 0) {
        state.rentRushTimer = 10.0;
        GintamaAudio.rentAlarm();
        setTsukkomi("⚠ 登势婆婆：「混蛋银时！把这月房租交出来！」（速度提升 · 得分 x2）");
      }
    }

    // 定时吐槽
    state.quoteTimer -= dt;
    if (state.quoteTimer <= 0) {
      state.quoteTimer = 8.5 + Math.random() * 5;
      if (state.rentRushTimer <= 0 && state.sugarRushTimer <= 0) {
        setTsukkomi(RANDOM_QUOTES[Math.floor(Math.random() * RANDOM_QUOTES.length)]);
      }
    }

    // 玩家垂直物理
    p.wasOnGround = p.onGround;
    if (!p.onGround) {
      p.vy += 1780 * dt;
      p.y += p.vy * dt;
      if (p.y >= GROUND_Y - p.h) {
        p.y = GROUND_Y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.jumpsLeft = 2;
        p.flipAngle = 0;
        if (!p.wasOnGround) {
          p.squashX = 1.18;
          p.squashY = 0.84;
          addBurst(p.x + p.w / 2, GROUND_Y - 2, "#cfc0ab", 6);
        }
      }
    }

    if (p.sliding) {
      p.slideTimer -= dt;
      if (p.slideTimer <= 0) {
        p.sliding = false;
      }
    }

    // 动作动画、弹性缩放、空翻、扬尘与暴走残影更新
    if (p.onGround) {
      p.runPhase += dt * (state.speed / 38);
      p.dustTimer -= dt;
      if (p.dustTimer <= 0) {
        p.dustTimer = p.sliding ? 0.05 : 0.16;
        state.particles.push({
          x: p.x + 8,
          y: GROUND_Y - 3,
          vx: -state.speed * 0.35 - Math.random() * 40,
          vy: -25 - Math.random() * 35,
          r: p.sliding ? 4 + Math.random() * 3 : 2.5 + Math.random() * 2.5,
          color: p.sliding ? "rgba(232, 221, 204, 0.85)" : "rgba(216, 203, 184, 0.72)",
          life: p.sliding ? 0.32 : 0.24
        });
      }
    }

    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.flipAngle > 0) {
      p.flipAngle += dt * 15;
      if (p.flipAngle >= Math.PI * 2) {
        p.flipAngle = 0;
      }
    }

    if (state.sugarRushTimer > 0) {
      p.trailTimer -= dt;
      if (p.trailTimer <= 0) {
        p.trailTimer = 0.045;
        const curPose = p.slashTimer > 0
          ? "slash"
          : !p.onGround
          ? "jump"
          : p.sliding
          ? "run1"
          : Math.floor(p.runPhase / Math.PI) % 2 === 0
          ? "run1"
          : "run2";
        p.trail.push({ x: p.x, y: p.y, pose: curPose });
        if (p.trail.length > 3) p.trail.shift();
      }
      // 让残影稍微向后滞留产生拉丝速度感
      p.trail.forEach((tr) => {
        tr.x -= state.speed * dt * 0.28;
      });
    } else if (p.trail.length > 0) {
      p.trail.length = 0;
    }

    // 玩家碰撞箱（滑铲时高度减半）
    const pBox = p.sliding
      ? { x: p.x + 6, y: p.y + p.h * 0.48, w: p.w - 8, h: p.h * 0.52 }
      : { x: p.x + 8, y: p.y + 8, w: p.w - 14, h: p.h - 10 };

    // 挥刀判定区
    const slashBox = p.slashTimer > 0
      ? { x: p.x + p.w * 0.45, y: p.y - 10, w: trait.slashReach, h: p.h + 18 }
      : null;

    // 生成障碍物与道具
    state.spawnObsTimer -= dt;
    if (state.spawnObsTimer <= 0) {
      spawnObstacle();
      const minGap = state.rentRushTimer > 0 ? 0.68 : 0.85;
      const maxGap = Math.max(minGap + 0.25, 1.65 - state.distance * 0.0005);
      state.spawnObsTimer = minGap + Math.random() * (maxGap - minGap);
    }

    state.spawnItemTimer -= dt;
    if (state.spawnItemTimer <= 0) {
      spawnItem();
      state.spawnItemTimer = 0.72 + Math.random() * 0.65;
    }

    // 更新障碍物
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      if (obs.knocked) {
        obs.x += obs.kvx * dt;
        obs.y += obs.kvy * dt;
        obs.kvy += 900 * dt;
        obs.spin = (obs.spin || 0) + 12 * dt;
        if (obs.x > WIDTH + 120 || obs.y > HEIGHT + 120) {
          state.obstacles.splice(i, 1);
        }
        continue;
      }

      obs.x -= (state.speed + (obs.vxExtra || 0)) * dt;

      // 糖分暴走撞飞一切
      if (state.sugarRushTimer > 0 && rectsOverlap(pBox, obs)) {
        obs.knocked = true;
        obs.kvx = 680;
        obs.kvy = -340;
        state.defusedCount += 1;
        state.combo += 1;
        state.comboTimer = 3.0;
        const pts = Math.floor(120 * trait.scoreMult);
        state.score += pts;
        GintamaAudio.defuse();
        addBurst(obs.x + obs.w / 2, obs.y + obs.h / 2, "#ffbe0b", 12);
        addPopup(obs.x, obs.y, `糖分粉碎 +${pts}!`, "#ffbe0b");
        continue;
      }

      // 挥刀劈飞可格挡物
      if (slashBox && rectsOverlap(slashBox, obs)) {
        if (obs.slashable) {
          obs.knocked = true;
          obs.kvx = 760;
          obs.kvy = -380;
          state.defusedCount += 1;
          state.combo += 1;
          state.comboTimer = 3.2;
          const bonus = Math.floor((trait.bombBonus + state.combo * 15) * trait.scoreMult);
          state.score += bonus;
          state.sugar = Math.min(100, state.sugar + 10 * trait.sugarMult);
          GintamaAudio.defuse();
          addBurst(obs.x + obs.w / 2, obs.y + obs.h / 2, "#3a86ff", 14);
          addPopup(obs.x, obs.y - 8, `漂亮反击 +${bonus}`, "#72efdd");
          if (obs.type === "katsura_bomb") {
            setTsukkomi(
              state.charId === "katsura"
                ? "桂：「哼，区区自制爆弹，在桂面前毫无意义！」"
                : "桂（远方）：「喂！那不是假发炸弹，是桂的爆弹啊！」"
            );
          } else if (obs.type === "just_we") {
            setTsukkomi("「JUST WE 被一刀劈飞了！这玩意到底为什么会爆炸啊！」");
          }
          continue;
        } else if (obs.type === "dark_egg") {
          // 用刀劈黑暗物质会触发搞笑提醒（不直接销毁）
          if (!obs.warned) {
            obs.warned = true;
            setTsukkomi("「住手！用洞爷湖去劈阿妙的黑暗料理只会溅得满身都是啊！」");
          }
        }
      }

      // 神乐的伞在非滑铲时能短暂抵挡高空炮弹
      if (
        state.charId === "kagura" &&
        obs.type === "okita_rocket" &&
        rectsOverlap(pBox, obs) &&
        !p.sliding
      ) {
        obs.knocked = true;
        obs.kvx = 580;
        obs.kvy = -300;
        state.score += 100;
        GintamaAudio.defuse();
        addPopup(obs.x, obs.y, "夜兔神伞弹开 +100", "#ff758f");
        continue;
      }

      // 碰撞扣血判定（略微缩小障碍命中盒以保证手感公平）
      const oBox = {
        x: obs.x + 7,
        y: obs.y + 6,
        w: Math.max(10, obs.w - 14),
        h: Math.max(10, obs.h - 10)
      };

      if (state.invulnTimer <= 0 && rectsOverlap(pBox, oBox)) {
        state.hp -= 1;
        state.invulnTimer = 1.35;
        state.combo = 0;
        GintamaAudio.hit();
        addBurst(p.x + p.w / 2, p.y + p.h / 2, "#e63946", 16);

        if (obs.type === "dark_egg") {
          setTsukkomi("「呕！！阿妙的黑暗物质入口即化（字面意义上的融化）！」");
        } else if (obs.type === "elizabeth") {
          setTsukkomi(`伊丽莎白举牌：『${obs.signText}……话说看路啊笨蛋！』`);
        } else if (obs.type === "sadaharu") {
          setTsukkomi("「痛痛痛！定春不要拿我的头当磨牙棒啊！」");
        } else if (state.charId === "katsura") {
          setTsukkomi("桂：「呃啊！不是被打中，只是战术失误……不是假发，是桂！」");
        } else {
          setTsukkomi("「好痛！谁在江户大街上乱丢炸弹啊！」");
        }

        if (state.hp <= 0) {
          endGame();
          return;
        }
      }

      if (obs.x + obs.w < -120) {
        state.obstacles.splice(i, 1);
      }
    }

    // 更新道具
    for (let i = state.items.length - 1; i >= 0; i--) {
      const it = state.items[i];
      it.x -= state.speed * dt;
      if (rectsOverlap(pBox, it)) {
        if (it.type === "strawberry_milk") {
          GintamaAudio.pickupMilk();
          if (state.hp < state.maxHp) {
            state.hp += 1;
            addPopup(it.x, it.y, "草莓牛奶 HP+1!", "#ff4d6d");
          } else {
            state.score += 180;
            addPopup(it.x, it.y, "草莓牛奶 +180!", "#ff4d6d");
          }
          state.sugar = Math.min(100, state.sugar + 32 * trait.sugarMult);
          addBurst(it.x + 15, it.y + 15, "#ff758f", 10);
          setTsukkomi("「果然还是草莓牛奶最补钙（和糖分）了！」");
        } else if (it.type === "jump") {
          addPopup(it.x, it.y, "少年JUMP 无敌暴走!", "#ffb703");
          triggerSugarRush(true);
        } else if (it.type === "mayo") {
          GintamaAudio.pickupCoin();
          const pts = Math.floor(150 * trait.scoreMult);
          state.score += pts;
          state.sugar = Math.min(100, state.sugar + 16 * trait.sugarMult);
          addPopup(it.x, it.y, `蛋黄酱 +${pts}`, "#ffd166");
          setTsukkomi("「为什么路上会掉土方的蛋黄酱啊！好腻但分数挺香……」");
        } else {
          GintamaAudio.pickupCoin();
          state.combo += 1;
          state.comboTimer = 2.6;
          const pts = Math.floor((80 + state.combo * 8) * trait.scoreMult);
          state.score += pts;
          state.sugar = Math.min(100, state.sugar + 8 * trait.sugarMult);
          addPopup(it.x, it.y, `+${pts}`, "#a8dadc");
        }
        state.items.splice(i, 1);
        continue;
      }
      if (it.x + it.w < -60) {
        state.items.splice(i, 1);
      }
    }

    // 粒子与飘字
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 450 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    updateHud();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scrollX = state ? state.scrollX : animTime * 110;
    const sugarRush = state ? state.sugarRushTimer > 0 : false;
    const rentRush = state ? state.rentRushTimer > 0 : false;

    GintamaSprites.drawBackground(ctx, WIDTH, HEIGHT, GROUND_Y, scrollX, sugarRush, rentRush, animTime);

    if (!state) {
      // 菜单预览态绘制所选角色轻快奔跑
      GintamaSprites.drawCharacter(ctx, selectedChar, {
        x: 160,
        y: GROUND_Y - 76,
        w: 44,
        h: 76,
        onGround: true,
        sliding: false,
        slashTimer: 0,
        animTime,
        runPhase: animTime * 8.5,
        squashX: 1,
        squashY: 1,
        flipAngle: 0,
        sugarRush: false,
        invulnTimer: 0
      });
      return;
    }

    // 道具
    state.items.forEach((it) => GintamaSprites.drawItem(ctx, it, animTime));
    // 障碍
    state.obstacles.forEach((obs) => GintamaSprites.drawObstacle(ctx, obs, animTime));
    // 主角
    GintamaSprites.drawCharacter(ctx, state.charId, {
      ...state.player,
      animTime,
      sugarRush: state.sugarRushTimer > 0,
      invulnTimer: state.invulnTimer
    });

    // 粒子
    state.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life * 1.4);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 飘字
    state.popups.forEach((pop) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.6);
      ctx.font = "900 16px Microsoft YaHei, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });

    // 舞台状态提示条（房租冲刺/无敌倒计时）
    if (state.sugarRushTimer > 0) {
      drawBanner(`★ 主角光环糖分暴走！剩余 ${state.sugarRushTimer.toFixed(1)}s ★`, "#ffbe0b", "#1e2430");
    } else if (state.rentRushTimer > 0) {
      drawBanner(`⚠ 登势婆婆催房租中！撑住 ${state.rentRushTimer.toFixed(1)}s (得分 x2) ⚠`, "#e63946", "#ffffff");
    } else {
      ctx.save();
      ctx.fillStyle = "rgba(24, 30, 42, 0.76)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(14, 14, 156, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`距离：${Math.floor(state.distance)} m`, 26, 29);
      ctx.restore();
    }
  }

  function drawBanner(text, bg, fg) {
    ctx.save();
    ctx.fillStyle = bg;
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(WIDTH / 2 - 220, 14, 440, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = "900 15px Microsoft YaHei, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, WIDTH / 2, 36);
    ctx.restore();
  }

  function endGame() {
    gameState = "gameover";
    GintamaAudio.gameOver();
    const finalScore = Math.floor(state.score);
    if (finalScore >= bestScore) {
      bestScore = finalScore;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    hudBest.textContent = bestScore;
    resScore.textContent = finalScore;
    resDist.textContent = `${Math.floor(state.distance)} m`;
    resDefused.textContent = `${state.defusedCount} 个`;
    resBest.textContent = bestScore;
    gameoverQuote.textContent = CHAR_TRAITS[state.charId].deathLine;
    overlayGameOver.classList.remove("hidden");
    updateHud();
  }

  function startGame() {
    resetRun();
    gameState = "playing";
    overlayStart.classList.add("hidden");
    overlayPause.classList.add("hidden");
    overlayGameOver.classList.add("hidden");
    GintamaAudio.ensure();
    updateHud();
  }

  function togglePause() {
    if (gameState === "playing") {
      gameState = "paused";
      overlayPause.classList.remove("hidden");
    } else if (gameState === "paused") {
      gameState = "playing";
      overlayPause.classList.add("hidden");
    }
  }

  function backToMenu() {
    gameState = "menu";
    state = null;
    overlayPause.classList.add("hidden");
    overlayGameOver.classList.add("hidden");
    overlayStart.classList.remove("hidden");
    setTsukkomi("「挑一位万事屋（或攘夷志士）成员准备开工吧！」");
  }

  // 主循环
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animTime += dt;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // 角色选择卡片事件
  document.querySelectorAll(".char-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll(".char-card").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
      selectedChar = card.dataset.char;
      setTsukkomi(CHAR_TRAITS[selectedChar].startLine);
    });
  });

  // 按钮绑定
  btnStart.addEventListener("click", startGame);
  btnRetry.addEventListener("click", startGame);
  btnPause.addEventListener("click", togglePause);
  btnResume.addEventListener("click", togglePause);
  btnBackMenu.addEventListener("click", backToMenu);
  btnChangeChar.addEventListener("click", backToMenu);

  btnSound.addEventListener("click", () => {
    GintamaAudio.muted = !GintamaAudio.muted;
    btnSound.textContent = GintamaAudio.muted ? "🔇 静音" : "🔊 音效";
  });

  // 底部按钮与画布点击
  ctrlJump.addEventListener("click", doJump);
  ctrlSlide.addEventListener("click", () => doSlide(true));
  ctrlSlash.addEventListener("click", doSlash);
  ctrlSugar.addEventListener("click", () => triggerSugarRush(false));
  canvas.addEventListener("pointerdown", () => {
    if (gameState === "playing") doSlash();
  });

  // 键盘控制
  window.addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "KeyM") {
      btnSound.click();
      return;
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      if (gameState === "playing" || gameState === "paused") togglePause();
      return;
    }
    if (gameState === "gameover" && e.code === "Enter") {
      startGame();
      return;
    }
    if (gameState !== "playing") return;

    if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
      doJump();
    } else if (e.code === "KeyS" || e.code === "ArrowDown") {
      doSlide(true);
    } else if (e.code === "KeyJ" || e.code === "KeyZ" || e.code === "KeyK") {
      doSlash();
    } else if (e.code === "KeyE" || e.code === "Enter") {
      triggerSugarRush(false);
    }
  });

  requestAnimationFrame(loop);
})();
