(function (global) {
  const CHAR_IDS = ["gintoki", "kagura", "shinpachi", "katsura"];
  const HEAD_EXPRS = ["run", "jump", "slash"];
  const LINE_COLOR = "#1b1f2a";
  const SKIN_COLOR = "#ffe2c6";
  const SKIN_SHADOW = "#f2c4a0";

  const CHAR_STYLES = {
    gintoki: {
      torsoTop: "#252932",
      torsoTrim: "#d62828",
      outerKimono: "#f4f7fb",
      kimonoShade: "#d9e2ec",
      waveBlue: "#3b82f6",
      sash: "#c1121f",
      pants: "#232730",
      pantsShade: "#161920",
      shoe: "#252932",
      sole: "#94a3b8",
      sleeveColor: "#252932",
      sleeveCuff: "#d62828",
      frontSleeveColor: "#f4f7fb",
      frontSleeveTrim: "#3b82f6",
      weapon: "bokuto",
      hairFlow: false
    },
    kagura: {
      torsoTop: "#d61c34",
      torsoShade: "#a91428",
      torsoTrim: "#f4c44e",
      pants: "#252932",
      legSkin: SKIN_COLOR,
      sock: "#f8fafc",
      shoe: "#f8fafc",
      sole: "#94a3b8",
      sleeveColor: "#d61c34",
      sleeveCuff: "#f4c44e",
      frontSleeveColor: "#d61c34",
      frontSleeveTrim: "#f4c44e",
      weapon: "umbrella",
      hairFlow: false
    },
    shinpachi: {
      torsoTop: "#f5f7fa",
      torsoShade: "#dce3ec",
      torsoTrim: "#cbd5e1",
      pants: "#24354d",
      pantsShade: "#1a2739",
      sash: "#1e293b",
      shoe: "#f8fafc",
      sandal: "#c8a97e",
      sandalStrap: "#1e293b",
      sleeveColor: "#f5f7fa",
      sleeveCuff: "#dce3ec",
      frontSleeveColor: "#f5f7fa",
      frontSleeveTrim: "#dce3ec",
      weapon: "bokken",
      hairFlow: false
    },
    katsura: {
      torsoTop: "#2b6e82",
      torsoShade: "#1f5262",
      torsoTrim: "#ffffff",
      sash: "#d4a342",
      pants: "#22324a",
      pantsShade: "#172336",
      shoe: "#f8fafc",
      sandal: "#c8a97e",
      sandalStrap: "#2b6e82",
      sleeveColor: "#2b6e82",
      sleeveCuff: "#1f5262",
      frontSleeveColor: "#2b6e82",
      frontSleeveTrim: "#1f5262",
      weapon: "katana",
      hairFlow: true
    }
  };

  const charHeads = {};
  const charFallbackSprites = {};
  CHAR_IDS.forEach((id) => {
    const fbImg = new Image();
    const fbEntry = { img: fbImg, loaded: false };
    fbImg.onload = () => {
      fbEntry.loaded = true;
    };
    fbImg.src = `assets/chars/${id}.png`;
    charFallbackSprites[id] = fbEntry;

    charHeads[id] = {};
    HEAD_EXPRS.forEach((expr) => {
      const hImg = new Image();
      const hEntry = { img: hImg, loaded: false };
      hImg.onload = () => {
        hEntry.loaded = true;
      };
      hImg.src = `assets/chars/${id}_head_${expr}.png`;
      charHeads[id][expr] = hEntry;
    });
  });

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
    const slashRadius = charId === "katsura" ? 74 : 60;
    const mainColor = sugarRush
      ? "rgba(255, 215, 0, 0.94)"
      : charId === "katsura"
      ? "rgba(58, 134, 255, 0.9)"
      : charId === "kagura"
      ? "rgba(217, 70, 239, 0.88)"
      : "rgba(90, 169, 230, 0.9)";

    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 13 * (1 - prog * 0.45);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(originX, originY, slashRadius, -Math.PI * 0.52, Math.PI * 0.38);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
    ctx.lineWidth = 4.5 * (1 - prog * 0.4);
    ctx.beginPath();
    ctx.arc(originX, originY, slashRadius - 2, -Math.PI * 0.45, Math.PI * 0.32);
    ctx.stroke();
    ctx.restore();
  }

  function solveRunLeg(phase) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    // s < 0: 向前抬腿迈步; s > 0: 向后蹬地并大力屈膝抬脚跟
    const thighA = s < 0 ? s * 0.82 : s * 0.72;
    const kneeBend = s > 0 ? 0.25 + s * 1.12 : 0.24 + Math.max(0, c) * 0.32;
    const footA = s > 0 ? 0.15 : -0.18;
    return { thighA, kneeBend, footA };
  }

  function computePose(charId, state) {
    const {
      vy = 0,
      onGround = true,
      sliding = false,
      slashTimer = 0,
      animTime = 0,
      invulnTimer = 0,
      runPhase = animTime * 11
    } = state;

    let hipY = -24;
    let torsoLean = 0.14;
    let headTilt = -0.06;
    let headExpr = "run";
    let clothWave = Math.sin(runPhase) * 0.22 + Math.sin(animTime * 9) * 0.08;

    let legBack = solveRunLeg(runPhase + Math.PI);
    let legFront = solveRunLeg(runPhase);

    // 双臂与腿反相大幅摆动
    const armPhase = Math.sin(runPhase);
    let armBack = {
      shoulderA: -0.25 + armPhase * 0.72,
      elbowB: -0.78 - Math.max(0, -armPhase) * 0.3
    };
    let armFront = {
      shoulderA: 0.18 - armPhase * 0.65,
      elbowB: -0.68 + Math.max(0, armPhase) * 0.2,
      weaponA: charId === "kagura" ? 0.95 : 0.55
    };

    if (!onGround) {
      headExpr = "jump";
      const rising = vy < 0;
      hipY = -23;
      torsoLean = rising ? 0.18 : 0.06;
      headTilt = rising ? -0.12 : 0.06;
      clothWave = (rising ? 0.48 : -0.35) + Math.sin(animTime * 16) * 0.12;
      legFront = {
        thighA: rising ? -0.95 : -0.58,
        kneeBend: rising ? 1.15 : 0.42,
        footA: 0.18
      };
      legBack = {
        thighA: rising ? 0.48 : 0.18,
        kneeBend: rising ? 0.72 : 0.85,
        footA: 0.25
      };
      armBack = {
        shoulderA: rising ? -1.45 : -0.95,
        elbowB: -0.45
      };
      armFront = {
        shoulderA: rising ? 0.42 : -0.35,
        elbowB: -0.55,
        weaponA: 0.65
      };
    } else if (sliding) {
      // 真实伸腿贴地滑铲
      hipY = -10;
      torsoLean = -0.82;
      headTilt = 0.72;
      clothWave = 0.55 + Math.sin(animTime * 28) * 0.1;
      legFront = { thighA: -1.36, kneeBend: 0.12, footA: -0.18 };
      legBack = { thighA: 0.52, kneeBend: 1.42, footA: 0.25 };
      armBack = { shoulderA: 0.92, elbowB: -0.25 };
      armFront = { shoulderA: -0.52, elbowB: -0.78, weaponA: 0.9 };
    } else {
      // 奔跑弹性步态起伏
      hipY = -24 - Math.abs(Math.sin(runPhase)) * 5.5;
      torsoLean = 0.16 + Math.sin(runPhase * 2) * 0.04;
      headTilt = -0.09 - Math.sin(runPhase * 2) * 0.03;
    }

    // 挥刀/挥伞上半身独立覆盖（奔跑、跳跃中皆可流畅挥斩）
    if (slashTimer > 0) {
      headExpr = "slash";
      const p = 1 - slashTimer / 0.24; // 0 -> 1
      torsoLean += p < 0.25 ? -0.12 : 0.28 * Math.sin(Math.min(1, (p - 0.25) / 0.6) * Math.PI);
      if (p < 0.22) {
        const t = p / 0.22;
        armFront = {
          shoulderA: -0.4 - t * 2.15,
          elbowB: -0.55,
          weaponA: 0.45
        };
      } else if (p < 0.78) {
        const t = (p - 0.22) / 0.56;
        const ease = 1 - Math.pow(1 - t, 2.2);
        armFront = {
          shoulderA: -2.55 + ease * 2.95,
          elbowB: -0.45 + ease * 0.35,
          weaponA: 0.45 + ease * 0.95
        };
      } else {
        const t = (p - 0.78) / 0.22;
        armFront = {
          shoulderA: 0.4 - t * 0.35,
          elbowB: -0.1 - t * 0.45,
          weaponA: 1.4 - t * 0.65
        };
      }
      armBack = { shoulderA: 0.68, elbowB: -0.62 };
    } else if (invulnTimer > 1.05) {
      headExpr = "jump";
      torsoLean = -0.16;
    }

    return { hipY, torsoLean, headTilt, headExpr, clothWave, legBack, legFront, armBack, armFront };
  }

  function drawLeg(ctx, charId, style, leg, isFront) {
    const thighLen = 12.5;
    const shinLen = 11.5;

    ctx.save();
    ctx.rotate(leg.thighA);

    // 大腿
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = LINE_COLOR;
    if (charId === "kagura") {
      ctx.fillStyle = style.pants; // 黑短裤
      drawRoundedRect(ctx, -4.8, -1, 9.6, thighLen * 0.85, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.legSkin;
      drawRoundedRect(ctx, -3.5, thighLen * 0.65, 7, thighLen * 0.45, 3);
      ctx.fill();
      ctx.stroke();
    } else if (charId === "shinpachi" || charId === "katsura") {
      // 宽松武士袴裤管
      ctx.fillStyle = isFront ? style.pants : style.pantsShade;
      ctx.beginPath();
      ctx.moveTo(-5.5, -1);
      ctx.lineTo(5.5, -1);
      ctx.lineTo(6.5, thighLen + 2);
      ctx.lineTo(-6.2, thighLen + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = isFront ? style.pants : style.pantsShade;
      drawRoundedRect(ctx, -4.5, -1, 9, thighLen + 2, 4);
      ctx.fill();
      ctx.stroke();
    }

    // 膝关节 -> 小腿
    ctx.translate(0, thighLen);
    ctx.rotate(leg.kneeBend);

    if (charId === "kagura") {
      ctx.fillStyle = style.legSkin;
      drawRoundedRect(ctx, -3.3, -1, 6.6, shinLen * 0.65, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.sock;
      drawRoundedRect(ctx, -3.4, shinLen * 0.5, 6.8, shinLen * 0.55, 2.5);
      ctx.fill();
      ctx.stroke();
    } else if (charId === "shinpachi" || charId === "katsura") {
      ctx.fillStyle = isFront ? style.pants : style.pantsShade;
      ctx.beginPath();
      ctx.moveTo(-5.6, -2);
      ctx.lineTo(5.6, -2);
      ctx.lineTo(4.2, shinLen * 0.72);
      ctx.lineTo(-4.2, shinLen * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 白足袋
      ctx.fillStyle = style.shoe;
      drawRoundedRect(ctx, -3.2, shinLen * 0.6, 6.4, shinLen * 0.45, 2.5);
      ctx.fill();
      ctx.stroke();
    } else {
      // 银时黑靴
      ctx.fillStyle = style.shoe;
      drawRoundedRect(ctx, -4.2, -1, 8.4, shinLen + 1, 3.5);
      ctx.fill();
      ctx.stroke();
    }

    // 脚踝 -> 鞋 / 草鞋
    ctx.translate(0, shinLen);
    ctx.rotate(leg.footA);

    if (charId === "shinpachi" || charId === "katsura") {
      // 白足袋 + 草鞋
      ctx.fillStyle = style.shoe;
      drawRoundedRect(ctx, -3.5, -2, 10.5, 5.2, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.sandal;
      drawRoundedRect(ctx, -4, 1.8, 12.5, 3.4, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = style.sandalStrap;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1.5, -0.5);
      ctx.lineTo(4.5, 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = style.shoe;
      drawRoundedRect(ctx, -4, -1.5, 12, 5.8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.sole;
      ctx.fillRect(-3.2, 2.8, 10.2, 1.6);
    }

    ctx.restore();
  }

  function drawWeapon(ctx, charId) {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = LINE_COLOR;
    if (charId === "gintoki" || charId === "shinpachi") {
      // 木刀（向斜上方伸出）
      ctx.fillStyle = "#5c3d2e";
      drawRoundedRect(ctx, -2.5, -4, 5, 11, 2);
      ctx.fill();
      ctx.stroke();
      if (charId === "shinpachi") {
        ctx.fillStyle = "#b08968";
        ctx.fillRect(-5, -5.5, 10, 3);
        ctx.strokeRect(-5, -5.5, 10, 3);
      }
      ctx.fillStyle = charId === "gintoki" ? "#8c5838" : "#9c6644";
      ctx.beginPath();
      ctx.moveTo(-2.4, -4);
      ctx.quadraticCurveTo(-1.5, -24, 1.5, -40);
      ctx.lineTo(4.2, -38.5);
      ctx.quadraticCurveTo(2.4, -22, 2.4, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (charId === "katsura") {
      // 银刃武士刀
      ctx.fillStyle = "#1f242d";
      drawRoundedRect(ctx, -2.4, -3, 4.8, 12, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d4a342";
      ctx.fillRect(-5.5, -5, 11, 3);
      ctx.strokeRect(-5.5, -5, 11, 3);
      ctx.fillStyle = "#e5e9f0";
      ctx.beginPath();
      ctx.moveTo(-2, -5);
      ctx.quadraticCurveTo(-1, -26, 2, -43);
      ctx.lineTo(4.5, -41);
      ctx.quadraticCurveTo(2.5, -24, 2, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (charId === "kagura") {
      // 紫阳伞（可向前突刺/挥击）
      ctx.strokeStyle = "#7c583c";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(0, -40);
      ctx.stroke();
      // 弯伞柄
      ctx.beginPath();
      ctx.arc(-3.5, 8, 3.5, 0, Math.PI);
      ctx.stroke();
      // 紫色伞身
      ctx.lineWidth = 2;
      ctx.strokeStyle = LINE_COLOR;
      ctx.fillStyle = "#6d3b9e";
      ctx.beginPath();
      ctx.moveTo(0, -42);
      ctx.lineTo(7.5, -10);
      ctx.lineTo(-7.5, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#4c1d95";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(-2.5, -11);
      ctx.moveTo(0, -40);
      ctx.lineTo(2.5, -11);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArm(ctx, charId, style, arm, isFront, withWeapon) {
    const upperLen = 10.5;
    const foreLen = 9.5;
    const sleeveCol = isFront ? style.frontSleeveColor : style.sleeveColor;
    const cuffCol = isFront ? style.frontSleeveTrim : style.sleeveCuff;

    ctx.save();
    ctx.rotate(arm.shoulderA);
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = LINE_COLOR;

    // 上臂袖子
    ctx.fillStyle = sleeveCol;
    drawRoundedRect(ctx, -4.2, -1.5, 8.4, upperLen + 2, 3.8);
    ctx.fill();
    ctx.stroke();

    ctx.translate(0, upperLen);
    ctx.rotate(arm.elbowB);

    // 前臂（银时后臂为裸臂，其余带袖口）
    if (charId === "gintoki" && !isFront) {
      ctx.fillStyle = cuffCol;
      ctx.fillRect(-4.1, -1, 8.2, 2.5);
      ctx.fillStyle = SKIN_COLOR;
      drawRoundedRect(ctx, -3.2, 0.5, 6.4, foreLen, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = sleeveCol;
      drawRoundedRect(ctx, -4.4, -1.5, 8.8, foreLen * 0.82, 3.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cuffCol;
      ctx.fillRect(-4.3, foreLen * 0.55, 8.6, 2.6);
    }

    ctx.translate(0, foreLen);
    if (withWeapon) {
      ctx.save();
      ctx.rotate(arm.weaponA || 0.55);
      drawWeapon(ctx, charId);
      ctx.restore();
    }
    // 手掌
    ctx.fillStyle = SKIN_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawFlowingBackHair(ctx, animTime, clothWave) {
    ctx.save();
    const w1 = Math.sin(animTime * 14) * 3.0 + clothWave * 7;
    const w2 = Math.cos(animTime * 12 + 0.8) * 3.4 + clothWave * 8;
    const w3 = Math.sin(animTime * 11 + 1.9) * 2.6 + clothWave * 6;

    // 底层深色阴影发幕（贴合耳后向背心飘垂）
    ctx.fillStyle = "#1b1b1c";
    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.bezierCurveTo(-18, -10, -24 - clothWave * 5, 8 + w3 * 0.4, -33 - Math.abs(clothWave) * 5, 22 + w3);
    ctx.bezierCurveTo(-22 - clothWave * 3, 20 + w3 * 0.6, -14, 12 + w3 * 0.25, -4, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 主层乌黑顺滑长直发（沿后脑勺圆弧切线顺势垂落，柔顺 S 形长发梢）
    ctx.fillStyle = "#313231";
    ctx.beginPath();
    ctx.moveTo(-9, -37);
    // 先沿后脑勺切线顺滑向下包裹，再做凹弧飘向远端长发尖
    ctx.bezierCurveTo(-18, -32, -20, -18, -45 - Math.abs(clothWave) * 7, 1 + w1);
    ctx.bezierCurveTo(-36 - clothWave * 4, 3 + w1 * 0.7, -30 - clothWave * 3, 3 + w1 * 0.5, -26 - clothWave * 3, 2 + w2 * 0.3);
    // 中层修长发缕
    ctx.bezierCurveTo(-32 - clothWave * 4, 6 + w2 * 0.5, -37 - Math.abs(clothWave) * 6, 10 + w2, -41 - Math.abs(clothWave) * 6, 14 + w2);
    ctx.bezierCurveTo(-32 - clothWave * 4, 14 + w2 * 0.7, -26 - clothWave * 3, 12 + w2 * 0.4, -22 - clothWave * 3, 10 + w3 * 0.3);
    // 下层柔顺发尾收拢回颈后
    ctx.bezierCurveTo(-26 - clothWave * 4, 14 + w3 * 0.55, -29 - Math.abs(clothWave) * 4, 17 + w3, -32 - Math.abs(clothWave) * 4, 21 + w3);
    ctx.bezierCurveTo(-20, 17 + w3 * 0.4, -12, 8, -5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 顺直发丝质感高光弧线与轻细发缝
    ctx.strokeStyle = "#484948";
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-14, -26);
    ctx.quadraticCurveTo(-21 - clothWave * 3, -14 + w1 * 0.3, -36 - Math.abs(clothWave) * 4, 0 + w1 * 0.65);
    ctx.moveTo(-14, -15);
    ctx.quadraticCurveTo(-21 - clothWave * 3, -3 + w2 * 0.35, -33 - Math.abs(clothWave) * 4, 10 + w2 * 0.7);
    ctx.stroke();

    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-17, -15);
    ctx.quadraticCurveTo(-24 - clothWave * 3, -6 + w1 * 0.35, -31 - Math.abs(clothWave) * 4, 2 + w1 * 0.6);
    ctx.stroke();
    ctx.restore();
  }

  function drawTorso(ctx, charId, style, clothWave) {
    ctx.save();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = LINE_COLOR;

    if (charId === "gintoki") {
      // 后和服衣摆飘动
      ctx.fillStyle = style.kimonoShade;
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.quadraticCurveTo(-22 - clothWave * 10, 4, -25 - clothWave * 12, 11);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 黑底红边内衬
      ctx.fillStyle = style.torsoTop;
      drawRoundedRect(ctx, -11, -25, 22, 26, 6);
      ctx.fill();
      ctx.stroke();
      // 红领边
      ctx.strokeStyle = style.torsoTrim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-3, -25);
      ctx.lineTo(4, -15);
      ctx.lineTo(9, -24);
      ctx.stroke();

      // 半披白和服 + 蓝云纹
      ctx.strokeStyle = LINE_COLOR;
      ctx.lineWidth = 2.3;
      ctx.fillStyle = style.outerKimono;
      ctx.beginPath();
      ctx.moveTo(-11, -6);
      ctx.lineTo(4, -25);
      ctx.lineTo(11, -24);
      ctx.lineTo(12, 4);
      ctx.lineTo(-10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 蓝波浪衣摆纹
      ctx.strokeStyle = style.waveBlue;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-18 - clothWave * 8, 8, 4.5, 0.3, Math.PI * 1.4);
      ctx.stroke();

      // 红色腰带
      ctx.strokeStyle = LINE_COLOR;
      ctx.lineWidth = 2;
      ctx.fillStyle = style.sash;
      drawRoundedRect(ctx, -11.5, -5, 23, 6.5, 2.5);
      ctx.fill();
      ctx.stroke();
    } else if (charId === "kagura") {
      // 飘动红金旗袍下摆
      ctx.fillStyle = style.torsoShade;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.quadraticCurveTo(-18 - clothWave * 9, 8, -20 - clothWave * 11, 14);
      ctx.lineTo(13 + clothWave * 4, 12);
      ctx.lineTo(10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 旗袍上身
      ctx.fillStyle = style.torsoTop;
      drawRoundedRect(ctx, -10.5, -25, 21, 26, 6);
      ctx.fill();
      ctx.stroke();

      // 金色领口与盘扣斜襟
      ctx.strokeStyle = style.torsoTrim;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(6, -24);
      ctx.moveTo(1, -24);
      ctx.lineTo(6, -15);
      ctx.lineTo(6, -4);
      ctx.moveTo(-17 - clothWave * 9, 13);
      ctx.lineTo(11 + clothWave * 4, 11);
      ctx.stroke();
    } else if (charId === "shinpachi") {
      // 白色道场服上衣 + 斜交领
      ctx.fillStyle = style.torsoTop;
      drawRoundedRect(ctx, -10.5, -25, 21, 23, 5.5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = LINE_COLOR;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, -25);
      ctx.lineTo(5, -14);
      ctx.moveTo(5, -25);
      ctx.lineTo(0, -19);
      ctx.stroke();

      // 深蓝武士袴腰部与飘动裙摆
      ctx.lineWidth = 2.2;
      ctx.fillStyle = style.pants;
      drawRoundedRect(ctx, -11.5, -7, 23, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.sash;
      ctx.fillRect(-11, -7.5, 22, 3.5);
    } else if (charId === "katsura") {
      // 青蓝武士和服
      ctx.fillStyle = style.torsoTop;
      drawRoundedRect(ctx, -11, -25, 22, 24, 6);
      ctx.fill();
      ctx.stroke();
      // 白色内领 V 字
      ctx.fillStyle = style.torsoTrim;
      ctx.beginPath();
      ctx.moveTo(-4, -25);
      ctx.lineTo(6, -25);
      ctx.lineTo(2, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 金黄腰带 + 深蓝袴腰
      ctx.fillStyle = style.sash;
      drawRoundedRect(ctx, -11.2, -6.5, 22.4, 5.5, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.pants;
      ctx.fillRect(-11, -1.5, 22, 5);
    }
    ctx.restore();
  }

  function drawAnimeHead(ctx, charId, headExpr) {
    const headMap = charHeads[charId];
    const entry = (headMap && headMap[headExpr] && headMap[headExpr].loaded)
      ? headMap[headExpr]
      : headMap && headMap.run && headMap.run.loaded
      ? headMap.run
      : null;

    if (entry) {
      const headSize = 60;
      // 160x160 头部图片统一脖颈锚点在 (80, 140) -> 缩放后 (30, 52.5)
      ctx.drawImage(entry.img, -30, -52.5, headSize, headSize);
      return;
    }

    // 未加载完时的五官矢量兜底
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = LINE_COLOR;
    ctx.fillStyle = SKIN_COLOR;
    ctx.beginPath();
    ctx.arc(0, -16, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1e2430";
    ctx.beginPath();
    ctx.arc(5, -16, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSkeletalCharacter(ctx, charId, poseState, animTime) {
    const style = CHAR_STYLES[charId] || CHAR_STYLES.gintoki;
    const pose = computePose(charId, { ...poseState, animTime });
    const { squashX = 1, squashY = 1, flipAngle = 0, slashTimer = 0, sliding = false } = poseState;

    ctx.save();
    const lungeX = slashTimer > 0 ? 9 * (slashTimer / 0.24) : 0;
    ctx.translate(lungeX, 0);
    ctx.scale(squashX, squashY);

    if (flipAngle > 0) {
      ctx.translate(0, -40);
      ctx.rotate(flipAngle);
      ctx.translate(0, 40);
    }

    // 髋部原点
    ctx.translate(0, pose.hipY);

    // 1. 后层飘动长发（桂：与头部完全同一骨骼原点与旋转，确保任何动作下紧贴后脑勺无缝衔接）
    if (style.hairFlow) {
      ctx.save();
      ctx.rotate(pose.torsoLean);
      ctx.translate(1, -24);
      ctx.rotate(pose.headTilt);
      drawFlowingBackHair(ctx, animTime, pose.clothWave);
      ctx.restore();
    }

    // 2. 后臂（身躯后侧）
    ctx.save();
    ctx.rotate(pose.torsoLean);
    ctx.translate(3, -20);
    drawArm(ctx, charId, style, pose.armBack, false, false);
    ctx.restore();

    // 3. 后腿（大腿 + 小腿 + 鞋）
    ctx.save();
    ctx.translate(-3, 0);
    drawLeg(ctx, charId, style, pose.legBack, false);
    ctx.restore();

    // 4. 躯干与服饰
    ctx.save();
    ctx.rotate(pose.torsoLean);
    drawTorso(ctx, charId, style, pose.clothWave);
    ctx.restore();

    // 5. 前腿（大腿 + 小腿 + 鞋）
    ctx.save();
    ctx.translate(3, 0);
    drawLeg(ctx, charId, style, pose.legFront, true);
    ctx.restore();

    // 6. 高清三表情原著头部（随脖颈旋转微俯仰）
    ctx.save();
    ctx.rotate(pose.torsoLean);
    ctx.translate(1, -24);
    ctx.rotate(pose.headTilt);
    drawAnimeHead(ctx, charId, pose.headExpr);
    ctx.restore();

    // 7. 前臂 + 随手臂挥舞的武器
    ctx.save();
    ctx.rotate(pose.torsoLean);
    ctx.translate(-3, -19);
    drawArm(ctx, charId, style, pose.armFront, true, true);
    ctx.restore();

    // 8. 滑铲风痕线
    if (sliding) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-48, 2);
      ctx.lineTo(-18, 2);
      ctx.moveTo(-58, -14);
      ctx.lineTo(-24, -14);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCharacter(ctx, charId, state) {
    const {
      x,
      y,
      w,
      h,
      vy = 0,
      onGround = true,
      sliding = false,
      slashTimer = 0,
      animTime = 0,
      sugarRush = false,
      invulnTimer = 0,
      runPhase = animTime * 11,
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
      ctx.fillStyle = "rgba(20, 26, 36, 0.26)";
      ctx.beginPath();
      ctx.ellipse(cx + (sliding ? 4 : 0), bottomY + 1, sliding ? 34 : 22, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 糖分暴走光环与完整骨骼运动残影
    if (sugarRush) {
      if (trail && trail.length > 0) {
        trail.forEach((tr, idx) => {
          ctx.save();
          ctx.globalAlpha = 0.14 + idx * 0.08;
          ctx.translate(tr.x + w / 2, tr.y + h);
          drawSkeletalCharacter(ctx, charId, tr, animTime);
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

    const headMap = charHeads[charId];
    const hasHead = headMap && (headMap.run.loaded || headMap.jump.loaded || headMap.slash.loaded);
    const fb = charFallbackSprites[charId];

    if (hasHead || !(fb && fb.loaded)) {
      ctx.save();
      ctx.translate(cx, bottomY);
      drawSkeletalCharacter(
        ctx,
        charId,
        { vy, onGround, sliding, slashTimer, invulnTimer, runPhase, squashX, squashY, flipAngle },
        animTime
      );
      drawSlashArc(ctx, charId, slashTimer, sugarRush, 20, -38);
      ctx.restore();
      ctx.restore();
      return;
    }

    // 若头部尚未加载完成但旧整图已缓存，临时兜底
    ctx.save();
    ctx.translate(cx, bottomY);
    const img = fb.img;
    const drawH = 92;
    const drawW = drawH * (img.naturalWidth / img.naturalHeight);
    ctx.drawImage(img, -drawW * 0.5, -drawH + 3, drawW, drawH);
    drawSlashArc(ctx, charId, slashTimer, sugarRush, 20, -38);
    ctx.restore();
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
