(() => {
  "use strict";

  const movement = {
    speed: 330,
    groundAcceleration: 2100,
    airAcceleration: 1450,
    groundFriction: 2200,
    airFriction: 380,
    gravity: 1650,
    jumpSpeed: 620,
    jumpBuffer: 0.13,
    coyoteTime: 0.12,
    dashSpeed: 620,
    dashDuration: 0.15,
    dashCooldown: 0.4,
    maxFallSpeed: 950,
  };

  function createPlatforms(data) {
    const islands = data.islands.map((island) => ({
      id: `island-${island.id}`,
      islandId: island.id,
      x: island.x,
      y: island.y,
      width: island.width,
      type: "island",
      secret: false,
    }));

    islands.push({
      id: `island-${data.hiddenIsland.id}`,
      islandId: data.hiddenIsland.id,
      x: data.hiddenIsland.x,
      y: data.hiddenIsland.y,
      width: data.hiddenIsland.width,
      type: "island",
      secret: true,
    });

    const floatingPlatforms = data.platforms.map((platform) => ({
      ...platform,
      baseX: platform.x,
      baseY: platform.y,
      phase: platform.phase || 0,
      deltaX: 0,
      deltaY: 0,
    }));

    return [...islands, ...floatingPlatforms];
  }

  function createPlayer(start) {
    return {
      x: start.x,
      y: start.y,
      width: 28,
      height: 38,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      platformId: null,
      jumpCount: 0,
      coyoteTimer: movement.coyoteTime,
      jumpBufferTimer: 0,
      dashTimer: 0,
      dashCooldownTimer: 0,
      hazardCooldownTimer: 0,
    };
  }

  function updatePlatforms(platforms, deltaTime) {
    platforms.forEach((platform) => {
      const previousX = platform.x;
      const previousY = platform.y;

      if (platform.type === "moving") {
        platform.phase += deltaTime * platform.speed;
        const offset = Math.sin(platform.phase) * platform.range;
        platform.x = platform.axis === "x" ? platform.baseX + offset : platform.baseX;
        platform.y = platform.axis === "y" ? platform.baseY + offset : platform.baseY;
      }

      platform.deltaX = platform.x - previousX;
      platform.deltaY = platform.y - previousY;
    });
  }

  function updatePlayer(player, controls, platforms, hazards, world, deltaTime, callbacks) {
    player.dashCooldownTimer = Math.max(0, player.dashCooldownTimer - deltaTime);
    player.hazardCooldownTimer = Math.max(0, player.hazardCooldownTimer - deltaTime);
    const previousPlatformId = player.onGround ? player.platformId : null;

    if (player.onGround && player.platformId) {
      const carriedBy = platforms.find((platform) => platform.id === player.platformId);
      if (carriedBy) {
        player.x += carriedBy.deltaX;
        player.y += carriedBy.deltaY;
      }
    }

    player.coyoteTimer = player.onGround
      ? movement.coyoteTime
      : Math.max(0, player.coyoteTimer - deltaTime);
    player.jumpBufferTimer = controls.jumpPressed
      ? movement.jumpBuffer
      : Math.max(0, player.jumpBufferTimer - deltaTime);

    const direction = Number(controls.right) - Number(controls.left);
    if (direction !== 0) {
      player.facing = direction;
      const acceleration = player.onGround ? movement.groundAcceleration : movement.airAcceleration;
      player.vx = approach(player.vx, direction * movement.speed, acceleration * deltaTime);
    } else {
      const friction = player.onGround ? movement.groundFriction : movement.airFriction;
      player.vx = approach(player.vx, 0, friction * deltaTime);
    }

    if (player.jumpBufferTimer > 0) {
      if (player.onGround || player.coyoteTimer > 0) {
        player.vy = -movement.jumpSpeed;
        player.jumpCount = 1;
        player.onGround = false;
        player.platformId = null;
        player.coyoteTimer = 0;
        player.jumpBufferTimer = 0;
        callbacks.onJump(false);
      } else if (player.jumpCount < 2) {
        player.vy = -movement.jumpSpeed * 0.9;
        player.jumpCount = 2;
        player.jumpBufferTimer = 0;
        callbacks.onJump(true);
      }
    }

    if (controls.dashPressed && player.dashCooldownTimer === 0) {
      player.dashTimer = movement.dashDuration;
      player.dashCooldownTimer = movement.dashCooldown;
      player.vx = player.facing * movement.dashSpeed;
      player.vy *= 0.22;
      callbacks.onDash();
    }

    if (player.dashTimer > 0) {
      player.dashTimer = Math.max(0, player.dashTimer - deltaTime);
      player.vx = player.facing * movement.dashSpeed;
      player.vy *= 0.88;
    } else {
      player.vy = Math.min(player.vy + movement.gravity * deltaTime, movement.maxFallSpeed);
    }

    player.x += player.vx * deltaTime;
    player.x = Math.max(0, Math.min(world.width - player.width, player.x));
    resolveLanding(player, platforms, deltaTime, callbacks, previousPlatformId);
    checkHazards(player, hazards, callbacks);

    if (player.y > world.floorY) {
      callbacks.onFall();
    }
  }

  function resolveLanding(player, platforms, deltaTime, callbacks, previousPlatformId) {
    const previousBottom = player.y + player.height;
    const nextBottom = player.y + player.height + player.vy * deltaTime;
    player.onGround = false;
    player.platformId = null;

    if (player.vy < 0) {
      player.y += player.vy * deltaTime;
      return;
    }

    let landing = null;
    // One-way top collisions avoid trapping the character on platform edges.
    for (const platform of platforms) {
      const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
      const crossedTop = previousBottom <= platform.y + 3 && nextBottom >= platform.y;
      if (overlapsX && crossedTop && (!landing || platform.y < landing.y)) {
        landing = platform;
      }
    }

    player.y += player.vy * deltaTime;
    if (!landing) {
      return;
    }

    player.y = landing.y - player.height;
    player.vy = 0;
    player.onGround = true;
    player.platformId = landing.id;
    player.jumpCount = 0;
    player.coyoteTimer = movement.coyoteTime;

    if (landing.type === "bouncy") {
      player.onGround = false;
      player.platformId = null;
      player.vy = -movement.jumpSpeed * 1.08;
      player.jumpCount = 1;
      callbacks.onBounce();
      return;
    }

    if (landing.islandId && previousPlatformId !== landing.id) {
      callbacks.onCheckpoint(landing.islandId);
    }
  }

  function checkHazards(player, hazards, callbacks) {
    if (player.hazardCooldownTimer > 0) {
      return;
    }

    for (const hazard of hazards) {
      if (!intersects(player, hazard)) {
        continue;
      }

      player.vx = -player.facing * 230;
      player.vy = -180;
      player.onGround = false;
      player.platformId = null;
      player.jumpCount = Math.min(player.jumpCount, 1);
      player.hazardCooldownTimer = 1.1;
      callbacks.onHazard();
      break;
    }
  }

  function findNearbyIsland(player, islands) {
    const playerX = player.x + player.width / 2;
    const playerY = player.y + player.height / 2;

    for (const island of islands) {
      const landmarkX = island.x + island.landmarkOffsetX;
      const landmarkY = island.y - 42;
      const horizontalDistance = Math.abs(playerX - landmarkX);
      const verticalDistance = Math.abs(playerY - landmarkY);
      if (horizontalDistance <= 104 && verticalDistance <= 112) {
        return island;
      }
    }

    return null;
  }

  function respawnPlayer(player, checkpoint) {
    player.x = checkpoint.x;
    player.y = checkpoint.y - player.height;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    player.platformId = null;
    player.jumpCount = 0;
    player.coyoteTimer = movement.coyoteTime;
    player.jumpBufferTimer = 0;
    player.dashTimer = 0;
    player.hazardCooldownTimer = 0.5;
  }

  function intersects(first, second) {
    return first.x < second.x + second.width
      && first.x + first.width > second.x
      && first.y < second.y + second.height
      && first.y + first.height > second.y;
  }

  function approach(current, target, amount) {
    if (current < target) {
      return Math.min(current + amount, target);
    }
    return Math.max(current - amount, target);
  }

  window.SkyPhysics = {
    createPlatforms,
    createPlayer,
    findNearbyIsland,
    intersects,
    respawnPlayer,
    updatePlatforms,
    updatePlayer,
  };
})();