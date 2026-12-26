(function (global) {
  const CHAR_IDS = ["gintoki", "kagura", "shinpachi", "katsura"];
  const POSES = ["run1", "run2", "jump", "slash"];
  const CHAR_ANCHORS = {
    gintoki: { run1: 0.457, run2: 0.629, jump: 0.531, slash: 0.448, default: 0.48 },
    kagura: { run1: 0.555, run2: 0.576, jump: 0.553, slash: 0.439, default: 0.52 },
    shinpachi: { run1: 0.61, run2: 0.453, jump: 0.524, slash: 0.424, default: 0.50 },
    katsura: { run1: 0.55, run2: 0.478, jump: 0.601, slash: 0.461, default: 0.50 }
  };

  const charSprites = {};
  const charPoses = {};
  CHAR_IDS.forEach((id) => {
    const img = new Image();
    const entry = { img, loaded: false };
    img.onload = () => {
      entry.loaded = true;
    };
    img.src = `assets/chars/${id}.png`;
    charSprites[id] = entry;

    charPoses[id] = {};
    POSES.forEach((pose) => {
      const pImg = new Image();
      const pEntry = { img: pImg, loaded: false };
      pImg.onload = () => {
        pEntry.loaded = true;
      };
      pImg.src = `assets/chars/${id}_${pose}.png`;
      charPoses[id][pose] = pEntry;
    });
  });

  function resolvePoseSprite(charId, poseName) {
    const poseEntry = charPoses[charId] && charPoses[charId][poseName];
    const anchors = CHAR_ANCHORS[charId] || {};
    if (poseEntry && poseEntry.loaded) {
      return {
        img: poseEntry.img,
        anchorX: anchors[poseName] || 0.5,
        pose: poseName
      };
    }
    const fallback = charSprites[charId];
    if (fallback && fallback.loaded) {
      return {
        img: fallback.img,
        anchorX: anchors.default || 0.5,
        pose: "default"
      };
    }
    return null;
  }

  const bgStreet = { img: new Image(), loaded: false };
  bgStreet.img.onload = () => {
    bgStreet.loaded = true;
  };
  bgStreet.img.src = "assets/bg/edo_street.jpg";

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawSlashArc(ctx, charId, slashTimer, sugarRush, originX, originY) {
    if (slashTimer <= 0) return;
    ctx.save();
    const prog = 1 - slashTimer / 0.24;
    const slashRadius = charId === "katsura" ? 72 : 58;
    const mainColor = sugarRush
      ? "rgba(255, 215, 0, 0.94)"
      : charId === "katsura"
      ? "rgba(58, 134, 255, 0.9)"
      : charId === "kagura"
      ? "rgba(217, 70, 239, 0.88)"
      : "rgba(90, 169, 230, 0.9)";

    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 12 * (1 - prog * 0.45);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(originX, originY, slashRadius, -Math.PI * 0.48, Math.PI * 0.36);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 4 * (1 - prog * 0.4);
    ctx.beginPath();
    ctx.arc(originX, originY, slashRadius - 2, -Math.PI * 0.42, Math.PI * 0.3);
    ctx.stroke();
    ctx.restore();
  }

  function drawCharacter(ctx, charId, state) {
    const {
      x,
      y,
      w,
      h,
      vy = 0,
      onGround,
      sliding,
      slashTimer,
      animTime,
      sugarRush,
      invulnTimer,
      runPhase = animTime * 9,
      squashX = 1,
      squashY = 1,
      flipAngle = 0,
      trail = []
    } = state;

    ctx.save();
    if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0 && !sugarRush) {
      ctx.globalAlpha = 0.45;
    }

    const cx = x + w / 2;
    const bottomY = y + h;

    // 地面脚底阴影
    if (onGround) {
      ctx.save();
      ctx.fillStyle = "rgba(20, 26, 36, 0.25)";
      ctx.beginPath();
      ctx.ellipse(cx + (sliding ? 6 : 0), bottomY + 1, sliding ? 34 : 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 糖分暴走光环与运动残影
    if (sugarRush) {
      if (trail && trail.length > 0) {
        trail.forEach((tr, idx) => {
          const tSprite = resolvePoseSprite(charId, tr.pose || "run1");
          if (!tSprite) return;
          ctx.save();
          ctx.globalAlpha = 0.14 + idx * 0.08;
          ctx.translate(tr.x + w / 2, tr.y + h);
          const drawH = 92;
          const drawW = drawH * (tSprite.img.naturalWidth / tSprite.img.naturalHeight);
          ctx.drawImage(tSprite.img, -drawW * tSprite.anchorX, -drawH + 3, drawW, drawH);
          ctx.restore();
        });
      }

      ctx.save();
      const pulse = 1 + Math.sin(animTime * 22) * 0.08;
      const grad = ctx.createRadialGradient(cx, y + h * 0.5, 10, cx, y + h * 0.5, 62 * pulse);
      grad.addColorStop(0, "rgba(255, 215, 0, 0.58)");
      grad.addColorStop(0.6, "rgba(255, 77, 109, 0.34)");
      grad.addColorStop(1, "rgba(255, 77, 109, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, y + h * 0.5, 62 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 选定当前动作帧
    let poseName = "run1";
    if (slashTimer > 0) {
      poseName = "slash";
    } else if (!onGround) {
      poseName = "jump";
    } else if (sliding) {
      poseName = "run1";
    } else {
      poseName = Math.floor(runPhase / Math.PI) % 2 === 0 ? "run1" : "run2";
    }

    const activeSprite = resolvePoseSprite(charId, poseName);

    if (activeSprite) {
      ctx.save();
      const lungeX = slashTimer > 0 ? 10 * (slashTimer / 0.24) : 0;
      const runStepBounce = onGround && !sliding && slashTimer <= 0 ? -Math.abs(Math.sin(runPhase)) * 7.5 : 0;

      ctx.translate(cx + lungeX, bottomY + runStepBounce);
      ctx.scale(squashX, squashY);

      if (sliding) {
        ctx.rotate(-0.44);
        ctx.scale(1.12, 0.62);
      } else if (!onGround) {
        if (flipAngle > 0) {
          ctx.translate(0, -44);
          ctx.rotate(flipAngle);
          ctx.translate(0, 44);
        } else {
          const airTilt = Math.max(-0.16, Math.min(0.18, vy * 0.00022));
          ctx.rotate(airTilt);
        }
      } else if (slashTimer > 0) {
        ctx.rotate(0.08 * (slashTimer / 0.24));
      } else {
        // 奔跑时呼吸与前倾摆动
        ctx.rotate(Math.sin(runPhase) * 0.055 + 0.04);
      }

      const img = activeSprite.img;
      const drawH = 92;
      const drawW = drawH * (img.naturalWidth / img.naturalHeight);
      ctx.drawImage(img, -drawW * activeSprite.anchorX, -drawH + 3, drawW, drawH);

      // 滑铲风痕线
      if (sliding) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-48, -14);
        ctx.lineTo(-18, -14);
        ctx.moveTo(-58, -28);
        ctx.lineTo(-26, -28);
        ctx.stroke();
      }

      drawSlashArc(ctx, charId, slashTimer, sugarRush, 22, -38);
      ctx.restore();
      ctx.restore();
      return;
    }

    const bob = onGround && !sliding ? Math.sin(animTime * 18) * 3 : 0;

    // 滑铲压扁或跑步上下律动（未加载图片时的矢量兜底）
    ctx.translate(cx, bottomY);
    if (sliding) {
      ctx.rotate(-0.42);
      ctx.scale(1.08, 0.64);
    }

    const legSwing = onGround && !sliding ? Math.sin(animTime * 18) * 10 : 6;

    // 1. 双腿 & 木屐/鞋
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";
    ctx.fillStyle = charId === "kagura" ? "#f8edeb" : "#2b2d42";
    // 左腿
    ctx.save();
    ctx.translate(-8, -16 + bob * 0.3);
    ctx.rotate((legSwing * Math.PI) / 180);
    drawRoundedRect(ctx, -5, 0, 10, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // 右腿
    ctx.save();
    ctx.translate(8, -16 + bob * 0.3);
    ctx.rotate((-legSwing * Math.PI) / 180);
    drawRoundedRect(ctx, -5, 0, 10, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. 身体服饰
    ctx.save();
    ctx.translate(0, -14 + bob);

    if (charId === "gintoki") {
      // 黑底内衬 + 蓝纹白和服
      ctx.fillStyle = "#1d222b";
      drawRoundedRect(ctx, -17, -42, 34, 42, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f4f6f9";
      drawRoundedRect(ctx, -16, -41, 24, 40, 6);
      ctx.fill();
      ctx.stroke();
      // 蓝云纹饰边
      ctx.strokeStyle = "#4895ef";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-6, -12, 7, 0.2, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4, -22, 6, 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 2;
      // 红色腰带
      ctx.fillStyle = "#c1121f";
      ctx.fillRect(-16, -15, 32, 6);
    } else if (charId === "kagura") {
      // 红色旗袍 + 金边
      ctx.fillStyle = "#d90429";
      drawRoundedRect(ctx, -16, -40, 32, 39, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-12, -36, 24, 30);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 2;
    } else if (charId === "shinpachi") {
      // 蓝白道场服
      ctx.fillStyle = "#edf2f4";
      drawRoundedRect(ctx, -15, -41, 30, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2b4570";
      drawRoundedRect(ctx, -16, -20, 32, 20, 4);
      ctx.fill();
      ctx.stroke();
    } else if (charId === "katsura") {
      // 桂小太郎：青蓝武士和服 + 白色羽织前襟 + 飘逸长发后摆
      ctx.fillStyle = "#1b1d26";
      ctx.beginPath();
      ctx.moveTo(-14, -44);
      ctx.quadraticCurveTo(-28 - Math.sin(animTime * 14) * 5, -20, -24 - Math.sin(animTime * 14) * 6, 2);
      ctx.lineTo(-8, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#28587b";
      drawRoundedRect(ctx, -16, -41, 32, 40, 7);
      ctx.fill();
      ctx.stroke();
      // 白色内领
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-6, -41);
      ctx.lineTo(6, -41);
      ctx.lineTo(0, -25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 腰带
      ctx.fillStyle = "#e09f3e";
      ctx.fillRect(-16, -15, 32, 5);
    }

    // 3. 头部与发型
    ctx.save();
    ctx.translate(0, -54);

    // 脸
    ctx.fillStyle = "#ffe5d0";
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (charId === "gintoki") {
      // 银色自然卷
      ctx.fillStyle = "#dce6f2";
      ctx.beginPath();
      ctx.arc(-2, -5, 17, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(16, 2);
      ctx.lineTo(11, -3);
      ctx.lineTo(5, 3);
      ctx.lineTo(-2, -4);
      ctx.lineTo(-10, 3);
      ctx.lineTo(-16, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 死鱼眼 + 眉鼻嘴
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, -2, 10, 5);
      ctx.fillStyle = "#1e2430";
      ctx.fillRect(0, -3, 10, 2);
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.arc(5.5, 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, 4);
      ctx.lineTo(12, 6);
      ctx.moveTo(4, 9);
      ctx.quadraticCurveTo(8, 11, 11, 8.5);
      ctx.stroke();
      ctx.lineWidth = 2;
    } else if (charId === "kagura") {
      // 橘红发 + 标志性双丸子头
      ctx.fillStyle = "#e76f51";
      ctx.beginPath();
      ctx.arc(0, -4, 16.5, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 丸子头罩
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(-15, -13, 7, 0, Math.PI * 2);
      ctx.arc(11, -15, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 蓝眼睛 + 元气笑脸
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(6, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#219ebc";
      ctx.beginPath();
      ctx.arc(6.5, 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(7.4, -0.6, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.arc(6.5, 7, 3.2, 0, Math.PI);
      ctx.fill();
    } else if (charId === "shinpachi") {
      // 深棕短发 + 闪亮眼镜本体
      ctx.fillStyle = "#5c4742";
      ctx.beginPath();
      ctx.arc(0, -5, 16.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.stroke();
      // 粗框眼镜（本体！）
      ctx.fillStyle = "#a8dadc";
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 2.6;
      ctx.fillRect(-3, -4, 10, 7);
      ctx.strokeRect(-3, -4, 10, 7);
      ctx.fillRect(9, -4, 10, 7);
      ctx.strokeRect(9, -4, 10, 7);
      // 眼镜反光
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-1, -2);
      ctx.lineTo(4, 1);
      ctx.moveTo(11, -2);
      ctx.lineTo(16, 1);
      ctx.stroke();
      // 吐槽大嘴
      ctx.fillStyle = "#d62828";
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(7, 8, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 2;
    } else if (charId === "katsura") {
      // 桂小太郎黑长直发 + 刘海
      ctx.fillStyle = "#1b1d26";
      ctx.beginPath();
      ctx.arc(-1, -5, 17, Math.PI * 0.8, Math.PI * 2.15);
      ctx.lineTo(15, 4);
      ctx.lineTo(8, -4);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 坚毅正经眼 + 剑眉 + 嘴
      ctx.fillStyle = "#fff";
      ctx.fillRect(2, -2, 8, 4);
      ctx.fillStyle = "#1e2430";
      ctx.beginPath();
      ctx.arc(6.5, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(1, -5, 10, 2);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, 8);
      ctx.lineTo(10, 8);
      ctx.stroke();
      ctx.lineWidth = 2;
    }

    ctx.restore();

    // 4. 武器与挥刀刀光
    ctx.save();
    ctx.translate(10, -24);
    const slashing = slashTimer > 0;
    const angle = slashing ? -0.9 + (1 - slashTimer / 0.24) * 2.1 : -0.35 + Math.sin(animTime * 14) * 0.08;
    ctx.rotate(angle);

    if (charId === "kagura") {
      // 神乐紫阳伞
      ctx.fillStyle = "#7b2cbf";
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(14, -10);
      ctx.lineTo(-8, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#3c096c";
      ctx.fillRect(-2, -10, 4, 20);
    } else if (charId === "katsura") {
      // 桂的武士刀（银刃黑柄）
      ctx.fillStyle = "#1e2430";
      ctx.fillRect(-2, 0, 5, 12);
      ctx.fillStyle = "#e5e9f0";
      ctx.fillRect(-1.5, -36, 4, 36);
      ctx.strokeRect(-1.5, -36, 4, 36);
    } else {
      // 洞爷湖木刀
      ctx.fillStyle = "#9c6644";
      ctx.fillRect(-2.5, -34, 5, 42);
      ctx.strokeRect(-2.5, -34, 5, 42);
      ctx.fillStyle = "#1e2430";
      ctx.fillRect(-3, 0, 6, 9);
    }
    ctx.restore();

    // 挥砍弧形刀光
    drawSlashArc(ctx, charId, slashTimer, sugarRush, 14, -26);

    ctx.restore(); // body
    ctx.restore();
  }

  function drawObstacle(ctx, obs, animTime) {
    const { type, x, y, w, h, signText, knocked } = obs;
    ctx.save();
    if (knocked) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(obs.spin || 0);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }

    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";

    if (type === "dark_egg") {
      // 阿妙的黑暗物质煎蛋
      ctx.fillStyle = "#2b193d";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.68, w * 0.48, h * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 焦糊蛋白蛋黄
      ctx.fillStyle = "#160c28";
      ctx.beginPath();
      ctx.arc(x + w * 0.48, y + h * 0.52, w * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 紫色毒气泡泡
      ctx.fillStyle = "rgba(157, 78, 221, 0.72)";
      const float1 = Math.sin(animTime * 8 + x) * 4;
      ctx.beginPath();
      ctx.arc(x + w * 0.3, y + 10 + float1, 6, 0, Math.PI * 2);
      ctx.arc(x + w * 0.68, y + 6 - float1, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e0aaff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("黑暗物质", x + w / 2, y + h - 4);
    } else if (type === "katsura_bomb") {
      // 假发的圆形炸弹（可劈飞）
      const cx = x + w / 2;
      const cy = y + h * 0.58;
      const r = w * 0.42;
      ctx.fillStyle = "#212529";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 导火索与火花
      ctx.strokeStyle = "#d4a373";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + 8, cy - r - 12, cx + 14, cy - r - 7);
      ctx.stroke();
      ctx.fillStyle = Math.floor(animTime * 20) % 2 === 0 ? "#ffbe0b" : "#fb5607";
      ctx.beginPath();
      ctx.arc(cx + 15, cy - r - 7, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // 桂字标贴
      ctx.fillStyle = "#3a86ff";
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("桂弹", cx, cy + 5);
    } else if (type === "just_we") {
      // JUST WE
      ctx.fillStyle = "#f77f00";
      drawRoundedRect(ctx, x + 8, y + 14, w - 16, h - 16, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f8f9fa";
      drawRoundedRect(ctx, x + 8, y + 2, w - 16, 18, 5);
      ctx.fill();
      ctx.stroke();
      // 呆滞表情
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(x + w * 0.38, y + 10, 2, 0, Math.PI * 2);
      ctx.arc(x + w * 0.62, y + 10, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + w * 0.38, y + 15, w * 0.24, 1.5);
      // 细棒手
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 24);
      ctx.lineTo(x + 1, y + 32);
      ctx.moveTo(x + w - 8, y + 24);
      ctx.lineTo(x + w - 1, y + 32);
      ctx.stroke();
    } else if (type === "sadaharu") {
      // 定春大白狗扑咬
      const cx = x + w / 2;
      const bounce = Math.sin(animTime * 16) * 3;
      ctx.fillStyle = "#ffffff";
      drawRoundedRect(ctx, x + 6, y + 12 + bounce, w - 12, h - 16, 18);
      ctx.fill();
      ctx.stroke();
      // 垂耳
      ctx.fillStyle = "#e9ecef";
      drawRoundedRect(ctx, x + 4, y + 18 + bounce, 10, 22, 5);
      ctx.fill();
      ctx.stroke();
      // 粗眉毛与大嘴
      ctx.fillStyle = "#1e2430";
      ctx.fillRect(x + 16, y + 21 + bounce, 8, 3);
      ctx.beginPath();
      ctx.arc(x + 20, y + 28 + bounce, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.arc(x + 18, y + 38 + bounce, 6, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#495057";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("定春", cx + 6, y + h - 8 + bounce);
    } else if (type === "elizabeth") {
      // 伊丽莎白举牌路障
      const cx = x + w * 0.6;
      // 白色身体
      ctx.fillStyle = "#ffffff";
      drawRoundedRect(ctx, cx - 18, y + 14, 36, h - 22, 16);
      ctx.fill();
      ctx.stroke();
      // 3根呆毛
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + 14);
      ctx.lineTo(cx - 8, y + 3);
      ctx.moveTo(cx, y + 14);
      ctx.lineTo(cx, y + 1);
      ctx.moveTo(cx + 5, y + 14);
      ctx.lineTo(cx + 8, y + 3);
      ctx.stroke();
      // 眼睛 + 3根睫毛
      [cx - 8, cx + 6].forEach((ex) => {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ex, y + 28, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(ex, y + 29, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      // 橘黄鸭嘴
      ctx.fillStyle = "#fb8500";
      ctx.beginPath();
      ctx.ellipse(cx - 1, y + 38, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 脚蹼
      ctx.fillRect(cx - 12, y + h - 8, 9, 6);
      ctx.fillRect(cx + 3, y + h - 8, 9, 6);
      // 举着的木牌
      ctx.fillStyle = "#d4a373";
      ctx.fillRect(x + 2, y + 22, 4, h - 32);
      ctx.fillStyle = "#fffdf7";
      ctx.strokeStyle = "#9c6644";
      ctx.lineWidth = 2.5;
      ctx.fillRect(x - 10, y + 4, 34, 26);
      ctx.strokeRect(x - 10, y + 4, 34, 26);
      ctx.fillStyle = "#1e2430";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(signText || "摸鱼", x + 7, y + 20);
    } else if (type === "okita_rocket") {
      // 冲田总悟的空中炮弹（需滑铲躲避或挥刀劈飞）
      const cy = y + h / 2;
      ctx.fillStyle = "#2b2d42";
      drawRoundedRect(ctx, x + 6, y + 4, w - 10, h - 8, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef233c";
      ctx.beginPath();
      ctx.arc(x + 10, cy, h * 0.36, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
      ctx.stroke();
      // 尾焰
      ctx.fillStyle = Math.floor(animTime * 24) % 2 === 0 ? "#ffb703" : "#fb5607";
      ctx.beginPath();
      ctx.moveTo(x + w - 4, cy - 6);
      ctx.lineTo(x + w + 14, cy);
      ctx.lineTo(x + w - 4, cy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("炮弹", x + w * 0.56, cy + 3);
    }

    ctx.restore();
  }

  function drawItem(ctx, item, animTime) {
    const { type, x, y, w, h } = item;
    const bob = Math.sin(animTime * 6 + x * 0.05) * 4;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2 + bob);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";

    if (type === "strawberry_milk") {
      // 草莓牛奶盒
      ctx.fillStyle = "#fff0f3";
      drawRoundedRect(ctx, -12, -16, 24, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff4d6d";
      ctx.fillRect(-12, -4, 24, 12);
      // 吸管
      ctx.strokeStyle = "#ff758f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, -16);
      ctx.lineTo(8, -23);
      ctx.lineTo(14, -23);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("苺", 0, 5);
    } else if (type === "jump") {
      // 《周刊少年 Jump》
      ctx.rotate(-0.12);
      ctx.fillStyle = "#ffb703";
      drawRoundedRect(ctx, -14, -17, 28, 34, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d90429";
      ctx.fillRect(-11, -11, 22, 12);
      ctx.fillStyle = "#fff";
      ctx.font = "900 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("JUMP", 0, -2);
      ctx.fillStyle = "#1e2430";
      ctx.font = "bold 8px sans-serif";
      ctx.fillText("无双", 0, 12);
    } else if (type === "mayo") {
      // 土方的蛋黄酱
      ctx.fillStyle = "#fefae0";
      drawRoundedRect(ctx, -10, -13, 20, 27, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e63946";
      ctx.fillRect(-5, -19, 10, 6);
      ctx.strokeRect(-5, -19, 10, 6);
      ctx.fillStyle = "#2b2d42";
      ctx.font = "bold 8px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MAYO", 0, 4);
    } else {
      // 委托大银币
      ctx.fillStyle = "#e9ecef";
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#457b9d";
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#1d3557";
      ctx.font = "900 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("銀", 0, 4);
    }
    ctx.restore();
  }

  function drawBackground(ctx, width, height, groundY, scrollX, sugarRush, rentRush, animTime = 0) {
    ctx.save();

    // 1. 天空渐变
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    if (sugarRush) {
      sky.addColorStop(0, "#ff595e");
      sky.addColorStop(1, "#ffca3a");
    } else if (rentRush) {
      sky.addColorStop(0, "#4a0819");
      sky.addColorStop(1, "#b5173e");
    } else {
      sky.addColorStop(0, "#6cc0e5");
      sky.addColorStop(1, "#eef8fb");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, groundY);

    // 2. 远景江户云朵与天人飞船剪影（仅底色兜底及天人飞船点缀）
    const farShift = (scrollX * 0.09) % width;
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    for (let rep = 0; rep < 2; rep++) {
      const ox = rep * width - farShift;
      ctx.beginPath();
      ctx.ellipse(ox + 180, 72, 54, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(ox + 215, 65, 36, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(ox + 560, 52, 60, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. 中景江户歌舞伎町卡通插画无缝卷动（含万事屋木楼、团子屋、居酒屋、樱花树、富士山与终端塔）
    if (bgStreet.loaded) {
      const tileW = bgStreet.img.naturalWidth;
      const midShift = (scrollX * 0.36) % tileW;
      for (let tx = -midShift; tx < width + tileW; tx += tileW) {
        ctx.drawImage(bgStreet.img, Math.floor(tx), 0, tileW + 1, groundY);
      }

      // 状态氛围叠色
      if (rentRush) {
        ctx.fillStyle = "rgba(185, 16, 48, 0.28)";
        ctx.fillRect(0, 0, width, groundY);
      } else if (sugarRush) {
        ctx.fillStyle = "rgba(255, 204, 51, 0.18)";
        ctx.fillRect(0, 0, width, groundY);
      }
    } else {
      // 未加载完成时的矢量江户屋檐兜底
      const midTile = 480;
      const midShift = (scrollX * 0.45) % midTile;
      for (let tx = -midShift; tx < width + midTile; tx += midTile) {
        ctx.fillStyle = "#c9b393";
        ctx.fillRect(tx + 20, groundY - 140, 190, 140);
        ctx.fillStyle = "#4a5759";
        ctx.beginPath();
        ctx.moveTo(tx + 8, groundY - 140);
        ctx.lineTo(tx + 115, groundY - 182);
        ctx.lineTo(tx + 222, groundY - 140);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 天人飞船远景巡航剪影
    const shipX = width - ((animTime * 42 + scrollX * 0.06) % (width + 260)) + 130;
    const shipY = 58 + Math.sin(animTime * 1.4) * 6;
    ctx.save();
    ctx.fillStyle = rentRush ? "rgba(255, 220, 220, 0.5)" : "rgba(42, 62, 92, 0.32)";
    ctx.beginPath();
    ctx.ellipse(shipX, shipY, 26, 7, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(shipX - 3, shipY - 5, 11, 5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. 阿姆斯特朗回旋加速喷气式阿姆斯特朗炮雪雕彩蛋（路边中前景视差）
    const eggTile = 920;
    const eggShift = (scrollX * 0.68) % eggTile;
    for (let ex = 520 - eggShift; ex < width + 100; ex += eggTile) {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(120, 140, 170, 0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, groundY - 8, 9, 0, Math.PI * 2);
      ctx.arc(ex + 18, groundY - 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawRoundedRect(ctx, ex + 4, groundY - 40, 10, 34, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. 飘落樱花花瓣
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const px = ((width + 80) - ((animTime * (55 + (i % 4) * 14) + scrollX * 0.55 + i * 97) % (width + 80)));
      const py = ((animTime * (28 + (i % 3) * 10) + i * 53) % (groundY - 12));
      const rot = animTime * 2.2 + i;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = i % 2 === 0 ? "rgba(255, 183, 206, 0.88)" : "rgba(255, 214, 228, 0.85)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 6. 糖分暴走速度线 & 催租红色警示暗角
    if (sugarRush) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 10; i++) {
        const ly = 32 + i * 38;
        const lx = ((scrollX * 2.5 + i * 130) % (width + 160)) - 120;
        ctx.beginPath();
        ctx.moveTo(width - lx, ly);
        ctx.lineTo(width - lx + 86, ly);
        ctx.stroke();
      }
    } else if (rentRush) {
      const pulseAlpha = 0.14 + Math.abs(Math.sin(animTime * 6)) * 0.16;
      const vig = ctx.createRadialGradient(width / 2, groundY / 2, width * 0.25, width / 2, groundY / 2, width * 0.62);
      vig.addColorStop(0, "rgba(230, 57, 70, 0)");
      vig.addColorStop(1, `rgba(214, 40, 40, ${pulseAlpha.toFixed(2)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, groundY);
    }

    // 7. 江户石板路面（带路缘高光与透视砖缝）
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, height);
    roadGrad.addColorStop(0, "#9c8974");
    roadGrad.addColorStop(0.25, "#877461");
    roadGrad.addColorStop(1, "#6f5d4d");
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY, width, height - groundY);

    // 路缘石边线
    ctx.fillStyle = "#56473b";
    ctx.fillRect(0, groundY, width, 6);
    ctx.fillStyle = "#b5a38d";
    ctx.fillRect(0, groundY + 6, width, 3);

    const tileW = 68;
    const roadShift = scrollX % tileW;
    ctx.strokeStyle = "#69584a";
    ctx.lineWidth = 2;
    for (let rx = -roadShift; rx < width + tileW; rx += tileW) {
      ctx.beginPath();
      ctx.moveTo(rx, groundY + 9);
      ctx.lineTo(rx - 16, height);
      ctx.stroke();
    }
    // 中间横砖缝
    ctx.strokeStyle = "rgba(86, 71, 59, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 38);
    ctx.lineTo(width, groundY + 38);
    ctx.stroke();

    ctx.restore();
  }

  global.GintamaSprites = {
    drawCharacter,
    drawObstacle,
    drawItem,
    drawBackground
  };
})(window);
