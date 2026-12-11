(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // The scene is built from canvas paths and shapes, with no external art assets.
  function createRenderer(canvas, data) {
    const context = canvas.getContext("2d", { alpha: false });
    const view = { width: 960, height: 540, ratio: 1 };
    const camera = { x: 0, y: 0 };
    let lastSize = "";

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      const width = Math.max(1, bounds.width);
      const height = Math.max(1, bounds.height);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const size = `${width}:${height}:${ratio}`;
      if (size === lastSize) {
        return;
      }

      lastSize = size;
      view.width = width;
      view.height = height;
      view.ratio = ratio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function updateCamera(player, deltaTime) {
      resize();
      const target = getCameraTarget(player);
      const smoothing = reducedMotion.matches ? 1 : 1 - Math.exp(-7 * deltaTime);
      camera.x += (target.x - camera.x) * smoothing;
      camera.y += (target.y - camera.y) * smoothing;
    }

    function resetCamera(player) {
      resize();
      const target = getCameraTarget(player);
      camera.x = target.x;
      camera.y = target.y;
    }

    function getCameraTarget(player) {
      return {
        x: clamp(player.x + player.width * 0.5 - view.width * 0.43, 0, data.world.width - view.width),
        y: clamp(player.y + player.height * 0.5 - view.height * 0.58, 0, data.world.height - view.height),
      };
    }

    function render(player, platforms, state, time) {
      resize();
      const centerProgress = clamp((camera.x + view.width * 0.5) / data.world.width, 0, 1);
      drawSky(centerProgress, state);
      drawParallax(time);
      context.save();
      context.translate(-Math.round(camera.x), -Math.round(camera.y));
      drawWorldDecorations(time);
      platforms.forEach((platform) => drawPlatform(platform, time));
      drawHazards(time);
      drawStars(state, time);
      drawLandmarks(data.islands, time);
      if (state.secretFound) {
        drawLandmarks([data.hiddenIsland], time);
      }
      drawPlayer(player, time);
      context.restore();
      drawVignette();
    }

    function drawSky(progress, state) {
      const night = [13, 23, 48];
      const twilight = [69, 92, 130];
      const sunrise = [211, 142, 113];
      let dawn = progress < 0.62
        ? mixColor(night, twilight, progress / 0.62)
        : mixColor(twilight, sunrise, (progress - 0.62) / 0.38);
      const ending = state.journeyComplete
        ? reducedMotion.matches ? 1 : state.endingProgress
        : 0;
      dawn = mixColor(dawn, [247, 185, 125], ending * 0.38);
      const horizon = mixColor(dawn, [247, 190, 133], 0.48);
      const gradient = context.createLinearGradient(0, 0, 0, view.height);
      gradient.addColorStop(0, rgb(dawn));
      gradient.addColorStop(0.7, rgb(horizon));
      gradient.addColorStop(1, "#f7c88c");
      context.fillStyle = gradient;
      context.fillRect(0, 0, view.width, view.height);

      const sunX = view.width * (0.76 - progress * 0.2);
      const sunY = view.height * (0.45 - progress * 0.22);
      context.globalAlpha = 0.22;
      context.fillStyle = "#fff1bd";
      context.beginPath();
      context.arc(sunX, sunY, 62 + ending * 28, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 0.9;
      context.beginPath();
      context.arc(sunX, sunY, 28 + ending * 8, 0, Math.PI * 2);
      context.fill();
      if (ending > 0) {
        context.globalAlpha = ending * 0.12;
        context.fillStyle = "#fff0bf";
        for (let ray = 0; ray < 7; ray += 1) {
          const x = (ray / 6) * view.width;
          context.beginPath();
          context.moveTo(sunX, sunY);
          context.lineTo(x, 0);
          context.lineTo(x + 24, 0);
          context.closePath();
          context.fill();
        }
      }
      context.globalAlpha = 1;
    }

    function drawParallax(time) {
      const drift = reducedMotion.matches ? 0 : time * 8;
      drawDistantRidges(0.12, "#425675", view.height * 0.64, drift);
      drawDistantRidges(0.23, "#344b68", view.height * 0.78, drift * 0.72);
      drawClouds(time);
      drawFireflies(time);
    }

    function drawDistantRidges(speed, color, baseline, drift) {
      const offset = (camera.x * speed + drift) % 310;
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(0, view.height);
      for (let x = -310 - offset; x <= view.width + 310; x += 310) {
        context.lineTo(x, baseline);
        context.quadraticCurveTo(x + 76, baseline - 72, x + 155, baseline);
        context.quadraticCurveTo(x + 226, baseline + 56, x + 310, baseline);
      }
      context.lineTo(view.width, view.height);
      context.closePath();
      context.fill();
    }

    function drawClouds(time) {
      const cloudGroups = [
        { y: 0.24, parallax: 0.08, scale: 1.1, color: "rgba(244, 224, 206, .32)" },
        { y: 0.39, parallax: 0.15, scale: 0.78, color: "rgba(245, 208, 184, .24)" },
      ];
      cloudGroups.forEach((group, groupIndex) => {
        const offset = (camera.x * group.parallax + (reducedMotion.matches ? 0 : time * (groupIndex ? 4 : 7))) % 360;
        for (let x = -360 - offset; x < view.width + 360; x += 360) {
          drawCloud(x, view.height * group.y + (groupIndex ? 38 : 0), group.scale, group.color);
        }
      });
    }

    function drawCloud(x, y, scale, color) {
      context.save();
      context.translate(x, y);
      context.scale(scale, scale);
      context.fillStyle = color;
      context.beginPath();
      context.ellipse(32, 12, 35, 10, 0, 0, Math.PI * 2);
      context.ellipse(22, 7, 17, 12, 0, 0, Math.PI * 2);
      context.ellipse(43, 4, 20, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    function drawFireflies(time) {
      for (let index = 0; index < 24; index += 1) {
        const x = ((index * 149 + 37) % view.width);
        const y = ((index * 83 + 29) % Math.floor(view.height * 0.78));
        const pulse = reducedMotion.matches ? 0.48 : 0.3 + (Math.sin(time * 1.4 + index) + 1) * 0.2;
        context.globalAlpha = pulse;
        context.fillStyle = index % 3 === 0 ? "#fff0bc" : "#b9daca";
        context.fillRect(x, y, index % 4 === 0 ? 2 : 1.5, index % 4 === 0 ? 2 : 1.5);
      }
      context.globalAlpha = 1;
    }

    function drawWorldDecorations(time) {
      const floorY = data.world.floorY + 45;
      context.fillStyle = "#26354b";
      context.fillRect(0, floorY, data.world.width, 180);
      for (let x = 0; x < data.world.width; x += 180) {
        context.fillStyle = x % 360 === 0 ? "#35455b" : "#2d3d53";
        context.beginPath();
        context.moveTo(x, floorY);
        context.lineTo(x + 70, floorY - 38);
        context.lineTo(x + 146, floorY);
        context.fill();
      }
      if (!reducedMotion.matches) {
        context.globalAlpha = 0.45;
        context.fillStyle = "#ffd694";
        context.fillRect(620 + Math.sin(time) * 4, 388, 2, 8);
        context.fillRect(1918 + Math.sin(time * 0.8) * 4, 376, 2, 8);
        context.globalAlpha = 1;
      }
    }

    function drawPlatform(platform, time) {
      const top = platform.y;
      const isIsland = platform.type === "island";
      if (isIsland) {
        const island = [...data.islands, data.hiddenIsland].find((item) => item.id === platform.islandId);
        const color = island ? island.color : "#91a3ae";
        context.fillStyle = "#24334a";
        context.beginPath();
        context.moveTo(platform.x + 14, top + 8);
        context.quadraticCurveTo(platform.x + platform.width * 0.3, top + 25, platform.x + platform.width * 0.55, top + 17);
        context.quadraticCurveTo(platform.x + platform.width * 0.8, top + 32, platform.x + platform.width - 10, top + 9);
        context.lineTo(platform.x + platform.width - 28, top + 50);
        context.quadraticCurveTo(platform.x + platform.width * 0.55, top + 69, platform.x + 35, top + 48);
        context.closePath();
        context.fill();
        context.fillStyle = color;
        context.beginPath();
        context.moveTo(platform.x + 10, top + 5);
        context.quadraticCurveTo(platform.x + platform.width * 0.26, top - 4, platform.x + platform.width * 0.48, top + 4);
        context.quadraticCurveTo(platform.x + platform.width * 0.76, top - 3, platform.x + platform.width - 8, top + 5);
        context.quadraticCurveTo(platform.x + platform.width * 0.77, top + 16, platform.x + platform.width * 0.5, top + 12);
        context.quadraticCurveTo(platform.x + platform.width * 0.22, top + 18, platform.x + 10, top + 5);
        context.fill();
        context.fillStyle = "rgba(255,255,255,.25)";
        context.fillRect(platform.x + 30, top + 3, platform.width * 0.28, 2);
        context.fillStyle = "#45604e";
        for (let tuft = 0; tuft < 5; tuft += 1) {
          const tuftX = platform.x + 40 + tuft * ((platform.width - 80) / 4);
          context.beginPath();
          context.moveTo(tuftX, top + 7);
          context.lineTo(tuftX + 3, top - 3 - (tuft % 2) * 3);
          context.lineTo(tuftX + 6, top + 8);
          context.fill();
        }
        return;
      }

      const bounce = platform.type === "bouncy" && !reducedMotion.matches ? Math.sin(time * 5) * 2 : 0;
      const cloudColor = platform.type === "bouncy" ? "#d6b3dd" : "#e2d9d4";
      context.fillStyle = "#52677b";
      context.beginPath();
      context.ellipse(platform.x + platform.width / 2, top + 8 + bounce, platform.width * 0.48, 11, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = cloudColor;
      context.beginPath();
      context.ellipse(platform.x + platform.width * 0.28, top + 4 + bounce, platform.width * 0.25, 10, 0, 0, Math.PI * 2);
      context.ellipse(platform.x + platform.width * 0.55, top + 1 + bounce, platform.width * 0.28, 12, 0, 0, Math.PI * 2);
      context.ellipse(platform.x + platform.width * 0.78, top + 5 + bounce, platform.width * 0.2, 9, 0, 0, Math.PI * 2);
      context.fill();
      if (platform.type === "bouncy") {
        context.strokeStyle = "#f4d0e9";
        context.lineWidth = 2;
        context.beginPath();
        context.arc(platform.x + platform.width / 2, top + 2 + bounce, 9, Math.PI, 0);
        context.stroke();
      }
    }

    function drawHazards(time) {
      data.hazards.forEach((hazard, index) => {
        context.save();
        context.translate(hazard.x + hazard.width / 2, hazard.y + hazard.height / 2);
        context.strokeStyle = "rgba(216, 236, 243, .5)";
        context.lineWidth = 2;
        for (let line = 0; line < 3; line += 1) {
          const sway = reducedMotion.matches ? 0 : Math.sin(time * 2 + index + line) * 5;
          context.beginPath();
          context.moveTo(-hazard.width / 2 + line * 3, -9 + line * 9);
          context.quadraticCurveTo(sway, -14 + line * 12, hazard.width / 2 - line * 5, -5 + line * 9);
          context.stroke();
        }
        context.restore();
      });
    }

    function drawStars(state, time) {
      data.stars.forEach((star, index) => {
        if (state.collectedStars.has(star.id) || (star.hidden && !state.secretFound)) {
          return;
        }

        const pulse = reducedMotion.matches ? 0 : Math.sin(time * 2.4 + index) * 3;
        context.save();
        context.translate(star.x, star.y + pulse);
        context.shadowBlur = 16;
        context.shadowColor = "#ffe4a1";
        context.fillStyle = "#ffe8a5";
        context.beginPath();
        for (let point = 0; point < 10; point += 1) {
          const angle = -Math.PI / 2 + point * Math.PI / 5;
          const radius = point % 2 === 0 ? 10 : 4;
          const px = Math.cos(angle) * radius;
          const py = Math.sin(angle) * radius;
          if (point === 0) {
            context.moveTo(px, py);
          } else {
            context.lineTo(px, py);
          }
        }
        context.closePath();
        context.fill();
        context.restore();
      });
    }

    function drawLandmarks(islands, time) {
      islands.forEach((island) => {
        const x = island.x + island.landmarkOffsetX;
        const y = island.y;
        context.save();
        context.translate(x, y);
        if (island.kind === "campus") {
          drawCampus(time);
        } else if (island.kind === "workshop") {
          drawWorkshop(time);
        } else if (island.kind === "lighthouse") {
          drawLighthouse(time);
        } else if (island.kind === "garden") {
          drawGarden(time);
        } else if (island.kind === "rocket") {
          drawRocketPad(time);
        } else {
          drawSecretLantern(time);
        }
        context.restore();
        context.fillStyle = "rgba(20, 31, 48, .82)";
        context.font = "600 12px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(island.title, x, y - 64);
      });
    }

    function drawCampus(time) {
      context.fillStyle = "#39495c";
      context.fillRect(-32, -53, 64, 51);
      context.fillStyle = "#e9c79d";
      context.beginPath();
      context.moveTo(-39, -51);
      context.lineTo(0, -76);
      context.lineTo(39, -51);
      context.closePath();
      context.fill();
      context.fillStyle = "#b4d2cc";
      [-21, -7, 7, 21].forEach((x) => context.fillRect(x - 3, -40, 6, 12));
      context.fillStyle = "#b97c68";
      context.fillRect(-6, -22, 12, 20);
      context.strokeStyle = "#d7e5d6";
      context.beginPath();
      context.moveTo(32, -53);
      context.lineTo(32, -82);
      context.stroke();
      context.fillStyle = "#df8d73";
      context.beginPath();
      context.moveTo(33, -81);
      context.lineTo(50, -76 + (reducedMotion.matches ? 0 : Math.sin(time * 3) * 2));
      context.lineTo(33, -71);
      context.fill();
    }

    function drawWorkshop(time) {
      context.fillStyle = "#354257";
      context.fillRect(-38, -54, 76, 52);
      context.fillStyle = "#6b7783";
      context.fillRect(-43, -59, 86, 8);
      [-25, 0, 25].forEach((x, index) => {
        context.fillStyle = index === 1 ? "#83e1cf" : "#8ab5d0";
        context.fillRect(x - 8, -44, 16, 20);
        context.fillStyle = "rgba(255,255,255,.58)";
        context.fillRect(x - 5, -40, 10, 2);
        context.fillRect(x - 5, -34, 7, 2);
      });
      context.fillStyle = "#657382";
      context.fillRect(-32, -19, 64, 5);
      context.fillStyle = "#d2a475";
      context.fillRect(-6, -14, 12, 13);
      if (!reducedMotion.matches) {
        context.globalAlpha = 0.35 + (Math.sin(time * 4) + 1) * 0.2;
        context.fillStyle = "#90eed5";
        context.fillRect(-30, -45, 10, 2);
        context.globalAlpha = 1;
      }
    }

    function drawLighthouse(time) {
      context.fillStyle = "#e1c49c";
      context.beginPath();
      context.moveTo(-20, -4);
      context.lineTo(-13, -65);
      context.lineTo(13, -65);
      context.lineTo(20, -4);
      context.closePath();
      context.fill();
      context.fillStyle = "#a85d5d";
      context.fillRect(-17, -48, 34, 8);
      context.fillRect(-15, -29, 30, 8);
      context.fillStyle = "#e7d8af";
      context.fillRect(-17, -72, 34, 10);
      context.fillStyle = "#f8dfa2";
      context.fillRect(-9, -69, 18, 5);
      const beamSway = reducedMotion.matches ? 0 : Math.sin(time * 1.2) * 7;
      [
        { endX: -92, top: -101, bottom: -53, color: "rgba(255, 228, 163, .16)" },
        { endX: 94, top: -94, bottom: -49, color: "rgba(151, 223, 218, .12)" },
        { endX: -56, top: -126, bottom: -85, color: "rgba(203, 176, 241, .11)" },
      ].forEach((beam) => {
        context.fillStyle = beam.color;
        context.beginPath();
        context.moveTo(0, -67);
        context.lineTo(beam.endX, beam.top + beamSway);
        context.lineTo(beam.endX, beam.bottom + beamSway);
        context.closePath();
        context.fill();
      });
    }

    function drawGarden(time) {
      context.fillStyle = "#735c4e";
      context.fillRect(-33, -16, 66, 13);
      for (let plant = 0; plant < 4; plant += 1) {
        const x = -26 + plant * 17;
        const sway = reducedMotion.matches ? 0 : Math.sin(time * 2 + plant) * 2;
        context.strokeStyle = plant % 2 ? "#87bd81" : "#acc77f";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(x, -16);
        context.quadraticCurveTo(x + sway, -31, x - 1 + sway, -40 - (plant % 2) * 5);
        context.stroke();
        context.fillStyle = plant % 2 ? "#e59c85" : "#f1d290";
        context.beginPath();
        context.arc(x - 1 + sway, -42 - (plant % 2) * 5, 5, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = "#475766";
      context.fillRect(-43, -22, 86, 5);
    }

    function drawRocketPad(time) {
      context.fillStyle = "#8b776b";
      context.fillRect(-45, -8, 90, 8);
      context.strokeStyle = "#c8b49a";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(-35, -8);
      context.lineTo(-23, -29);
      context.lineTo(23, -29);
      context.lineTo(35, -8);
      context.stroke();
      context.fillStyle = "#e7ded0";
      context.beginPath();
      context.moveTo(0, -73);
      context.quadraticCurveTo(20, -60, 14, -31);
      context.lineTo(-14, -31);
      context.quadraticCurveTo(-20, -60, 0, -73);
      context.fill();
      context.fillStyle = "#bd726a";
      context.fillRect(-14, -43, 28, 8);
      context.fillStyle = "#83b8be";
      context.beginPath();
      context.arc(0, -55, 5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#e49f72";
      context.beginPath();
      context.moveTo(-8, -30);
      context.lineTo(0, -20 - (reducedMotion.matches ? 0 : Math.sin(time * 9) * 5));
      context.lineTo(8, -30);
      context.fill();
    }

    function drawSecretLantern(time) {
      context.strokeStyle = "#d8bee9";
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, -23, 25, Math.PI, 0);
      context.lineTo(25, -2);
      context.stroke();
      context.fillStyle = "#c4a0df";
      context.fillRect(-6, -39, 12, 20);
      context.globalAlpha = reducedMotion.matches ? 0.65 : 0.45 + (Math.sin(time * 2) + 1) * 0.2;
      context.fillStyle = "#fff0c3";
      context.beginPath();
      context.arc(0, -29, 6, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }

    function drawPlayer(player, time) {
      const running = player.onGround && Math.abs(player.vx) > 24;
      const rising = !player.onGround && player.vy < -90;
      const falling = !player.onGround && player.vy > 90;
      const cycle = reducedMotion.matches ? 0 : Math.sin(time * 13);
      const hop = running ? Math.abs(cycle) * 2 : 0;
      const breathe = !running && player.onGround && !reducedMotion.matches ? Math.sin(time * 2) * 0.6 : 0;
      const x = Math.round(player.x + player.width / 2);
      const y = Math.round(player.y + hop + breathe);
      context.save();
      context.translate(x, y);
      context.scale(player.facing, 1);
      context.fillStyle = "rgba(22, 35, 53, .28)";
      context.beginPath();
      context.ellipse(0, player.height + 3, 13, 4, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#27374a";
      context.fillRect(-9, 11, 18, 20);
      context.fillStyle = "#e4b894";
      context.beginPath();
      context.arc(0, 3, 10, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#342c38";
      context.beginPath();
      context.arc(0, 0, 10, Math.PI, Math.PI * 2);
      context.lineTo(9, 2);
      context.lineTo(-8, 2);
      context.fill();
      context.fillStyle = "#26374b";
      context.fillRect(3, 4, 2, 2);
      context.strokeStyle = "#c47f6e";
      context.lineWidth = 4;
      context.lineCap = "round";
      context.beginPath();
      if (running) {
        context.moveTo(-5, 27);
        context.lineTo(-5 - cycle * 4, 35);
        context.moveTo(5, 27);
        context.lineTo(5 + cycle * 4, 35);
        context.moveTo(-8, 17);
        context.lineTo(-11 + cycle * 2, 24);
        context.moveTo(8, 17);
        context.lineTo(11 - cycle * 2, 24);
      } else if (rising) {
        context.moveTo(-5, 27);
        context.lineTo(-9, 32);
        context.moveTo(5, 27);
        context.lineTo(9, 32);
        context.moveTo(-8, 17);
        context.lineTo(-13, 12);
        context.moveTo(8, 17);
        context.lineTo(13, 12);
      } else if (falling) {
        context.moveTo(-5, 27);
        context.lineTo(-10, 34);
        context.moveTo(5, 27);
        context.lineTo(10, 34);
        context.moveTo(-8, 17);
        context.lineTo(-13, 21);
        context.moveTo(8, 17);
        context.lineTo(13, 21);
      } else {
        context.moveTo(-5, 27);
        context.lineTo(-6, 35);
        context.moveTo(5, 27);
        context.lineTo(6, 35);
        context.moveTo(-8, 17);
        context.lineTo(-10, 24);
        context.moveTo(8, 17);
        context.lineTo(10, 24);
      }
      context.stroke();
      if (player.dashTimer > 0) {
        context.globalAlpha = 0.35;
        context.fillStyle = "#d2f3df";
        context.fillRect(-25, 9, 15, 18);
        context.globalAlpha = 1;
      }
      context.restore();
    }

    function drawVignette() {
      const gradient = context.createRadialGradient(
        view.width / 2,
        view.height / 2,
        view.height * 0.16,
        view.width / 2,
        view.height / 2,
        view.width * 0.72
      );
      gradient.addColorStop(0, "rgba(12, 19, 33, 0)");
      gradient.addColorStop(1, "rgba(12, 19, 33, .18)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, view.width, view.height);
    }

    return {
      render,
      resetCamera,
      updateCamera,
    };
  }

  function mixColor(first, second, amount) {
    const ratio = clamp(amount, 0, 1);
    return first.map((channel, index) => Math.round(channel + (second[index] - channel) * ratio));
  }

  function rgb(color) {
    return `rgb(${color[0]} ${color[1]} ${color[2]})`;
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  window.SkyRenderer = { createRenderer };
})();