(function (global) {
  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawCharacter(ctx, charId, state) {
    // state: { x, y, w, h, vy, onGround, sliding, slashTimer, animTime, sugarRush, invulnTimer }
    const { x, y, w, h, onGround, sliding, slashTimer, animTime, sugarRush, invulnTimer } = state;

    if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0 && !sugarRush) {
      ctx.globalAlpha = 0.45;
    }

    ctx.save();
    const cx = x + w / 2;
    const bottomY = y + h;

    // 糖分暴走光环
    if (sugarRush) {
      ctx.save();
      const pulse = 1 + Math.sin(animTime * 22) * 0.08;
      const grad = ctx.createRadialGradient(cx, y + h * 0.5, 10, cx, y + h * 0.5, 58 * pulse);
      grad.addColorStop(0, "rgba(255, 215, 0, 0.55)");
      grad.addColorStop(0.6, "rgba(255, 77, 109, 0.32)");
      grad.addColorStop(1, "rgba(255, 77, 109, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, y + h * 0.5, 58 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 滑铲压扁或跑步上下律动
    const bob = onGround && !sliding ? Math.sin(animTime * 18) * 3 : 0;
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
      // 死鱼眼
      ctx.fillStyle = "#1e2430";
      ctx.fillRect(1, -2, 8, 2);
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.arc(5, 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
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
      // 蓝眼睛
      ctx.fillStyle = "#219ebc";
      ctx.beginPath();
      ctx.arc(6, 1, 3, 0, Math.PI * 2);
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
      ctx.strokeStyle = "#1e2430";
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
      // 坚毅正经眼
      ctx.fillStyle = "#1e2430";
      ctx.beginPath();
      ctx.arc(6, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(2, -5, 9, 2);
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
    if (slashing) {
      ctx.save();
      const prog = 1 - slashTimer / 0.24;
      const slashRadius = charId === "katsura" ? 68 : 56;
      ctx.strokeStyle = sugarRush
        ? "rgba(255, 215, 0, 0.92)"
        : charId === "katsura"
        ? "rgba(58, 134, 255, 0.88)"
        : "rgba(90, 169, 230, 0.88)";
      ctx.lineWidth = 10 * (1 - prog * 0.5);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(14, -26, slashRadius, -Math.PI * 0.45, Math.PI * 0.35);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore(); // body
    ctx.restore();
    ctx.globalAlpha = 1;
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

  function drawBackground(ctx, width, height, groundY, scrollX, sugarRush, rentRush) {
    // 1. 天空渐变
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    if (sugarRush) {
      sky.addColorStop(0, "#ff595e");
      sky.addColorStop(1, "#ffca3a");
    } else if (rentRush) {
      sky.addColorStop(0, "#590d22");
      sky.addColorStop(1, "#c9184a");
    } else {
      sky.addColorStop(0, "#7ec8e3");
      sky.addColorStop(1, "#f1faee");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, groundY);

    // 2. 远景江户终端塔（天人宇宙港）与富士山剪影
    ctx.save();
    ctx.fillStyle = sugarRush ? "rgba(255,255,255,0.22)" : "rgba(100, 130, 165, 0.25)";
    const farShift = (scrollX * 0.12) % width;
    for (let rep = 0; rep < 2; rep++) {
      const ox = rep * width - farShift;
      // 终端高塔
      ctx.fillRect(ox + 680, groundY - 250, 34, 250);
      ctx.beginPath();
      ctx.arc(ox + 697, groundY - 255, 22, 0, Math.PI * 2);
      ctx.fill();
      // 远山
      ctx.beginPath();
      ctx.moveTo(ox + 80, groundY);
      ctx.lineTo(ox + 210, groundY - 125);
      ctx.lineTo(ox + 340, groundY);
      ctx.fill();
    }
    ctx.restore();

    // 3. 中景江户屋檐、万事屋看板 & 阿姆斯特朗炮雪雕彩蛋
    const midTile = 480;
    const midShift = (scrollX * 0.45) % midTile;
    for (let tx = -midShift; tx < width + midTile; tx += midTile) {
      // 木屋轮廓
      ctx.fillStyle = "#c9b393";
      ctx.fillRect(tx + 20, groundY - 140, 190, 140);
      ctx.fillStyle = "#4a5759";
      ctx.beginPath();
      ctx.moveTo(tx + 8, groundY - 140);
      ctx.lineTo(tx + 115, groundY - 182);
      ctx.lineTo(tx + 222, groundY - 140);
      ctx.closePath();
      ctx.fill();
      // 「万事屋」小木牌
      ctx.fillStyle = "#fffdf7";
      ctx.fillRect(tx + 55, groundY - 120, 70, 30);
      ctx.strokeStyle = "#7b4f2b";
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 55, groundY - 120, 70, 30);
      ctx.fillStyle = "#1e2430";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("万事屋銀", tx + 90, groundY - 101);

      // 隔壁团子屋/雪雕彩蛋
      ctx.fillStyle = "#d8c4a6";
      ctx.fillRect(tx + 250, groundY - 110, 150, 110);
      ctx.fillStyle = "#5c677d";
      ctx.fillRect(tx + 240, groundY - 122, 170, 15);
      // 传说中的雪雕（高还原度！）
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(tx + 432, groundY - 8, 9, 0, Math.PI * 2);
      ctx.arc(tx + 450, groundY - 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(tx + 436, groundY - 40, 10, 34);
    }

    // 4. 糖分暴走速度线
    if (sugarRush) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const ly = 35 + i * 38;
        const lx = ((scrollX * 2.5 + i * 130) % (width + 160)) - 120;
        ctx.beginPath();
        ctx.moveTo(width - lx, ly);
        ctx.lineTo(width - lx + 80, ly);
        ctx.stroke();
      }
    }

    // 5. 江户石板路面
    ctx.fillStyle = "#8d7b68";
    ctx.fillRect(0, groundY, width, height - groundY);
    ctx.fillStyle = "#6c584c";
    ctx.fillRect(0, groundY, width, 6);

    const tileW = 64;
    const roadShift = scrollX % tileW;
    ctx.strokeStyle = "#776656";
    ctx.lineWidth = 2;
    for (let rx = -roadShift; rx < width + tileW; rx += tileW) {
      ctx.beginPath();
      ctx.moveTo(rx, groundY + 6);
      ctx.lineTo(rx - 14, height);
      ctx.stroke();
    }
  }

  global.GintamaSprites = {
    drawCharacter,
    drawObstacle,
    drawItem,
    drawBackground
  };
})(window);
