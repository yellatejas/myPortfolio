// Distances are in meters. Player 0 is at the near end, player 1 at the far end.
const table = { length: 2.74, halfWidth: 0.7625, net: 0.1525 };
const gravity = 9.81;
const radius = 0.02;
const reach = 0.135;
const end = [-0.045, table.length + 0.045];
const limit = (value, min, max) => Math.max(min, Math.min(max, value));
const random = () => Math.random() * 2 - 1;

const opponents = {
  easy:   { reaction: 0.29, speed: 1.12, error: 0.156, aim: 0.37 },
  medium: { reaction: 0.25, speed: 1.30, error: 0.13, aim: 0.52 },
  hard:   { reaction: 0.20, speed: 1.58, error: 0.09, aim: 0.66 }
};

function serverFor(scores, firstServer) {
  const played = scores[0] + scores[1];
  // At deuce, switch after every point instead of every two.
  const turns = played < 20 ? Math.floor(played / 2) : 10 + played - 20;
  return (firstServer + turns) % 2;
}

function hasWon(scores) {
  return Math.max(...scores) >= 11 && Math.abs(scores[0] - scores[1]) >= 2;
}

function makePaddle() {
  return { x: 0, speed: 0, swing: 0 };
}

function movePaddle(paddle, target, speed, dt) {
  const distance = limit(target, -0.94, 0.94) - paddle.x;
  const step = limit(distance, -speed * dt, speed * dt);
  paddle.x += step;
  // Smooth the velocity so a mouse movement between frames still influences a hit.
  paddle.speed += (step / dt - paddle.speed) * Math.min(1, 25 * dt);
  paddle.swing = Math.max(0, paddle.swing - dt * 6);
}

function readyBall(player, x) {
  return {
    x, y: end[player], z: 0.32, vx: 0, vy: 0, vz: 0,
    hitter: player, serve: true, crossed: false, netTouch: false, bounces: 0, rally: 0
  };
}

function serveBall(ball, paddle, cpu) {
  const direction = ball.hitter === 0 ? 1 : -1;
  const target = cpu ? random() * cpu.aim : limit(paddle.speed * 0.17 + random() * 0.09, -0.5, 0.5);
  ball.vx = (target - ball.x) / 0.77;
  ball.vy = direction * 3.7;
  ball.vz = -0.85;
  paddle.swing = 1;
}

function returnBall(ball, player, paddle, cpu) {
  const offset = (ball.x - paddle.x) / reach;
  const direction = player === 0 ? 1 : -1;
  const drive = Math.min(1, Math.abs(paddle.speed) / 2.6);
  const target = cpu
    ? random() * cpu.aim
    : limit(offset * 0.71 + paddle.speed * 0.15 + ball.vx * 0.045 + random() * 0.045, -0.94, 0.94);

  // Choose a landing depth and solve the gravity arc for the height at the net.
  // Faster swings give flatter shots. A thin edge hit can go wide or hit the tape.
  // A higher arc gives the receiver time to reach the deeper bounce.
  const depth = 2.18 + 0.2 * drive + 0.09 * random();
  const fraction = (table.length / 2 + 0.045) / depth;
  const netHeight = 0.37 - 0.05 * drive - 0.006 * Math.min(9, ball.rally)
    - 0.046 * Math.abs(offset) ** 4;
  const rise = netHeight - (ball.z - radius) * (1 - fraction);
  const flight = Math.sqrt(2 * Math.max(0.145, rise) / (gravity * fraction * (1 - fraction)));
  const toEnd = flight * (end[1] - end[0]) / depth;

  ball.vx = (target - ball.x) / toEnd;
  ball.vy = direction * depth / flight;
  ball.vz = (radius - ball.z) / flight + gravity * flight / 2;
  ball.hitter = player;
  ball.serve = false;
  ball.crossed = false;
  ball.netTouch = false;
  ball.bounces = 0;
  ball.rally++;
  paddle.swing = 1;
}

// The AI reacts once per incoming shot. It can misjudge a shot or arrive late.
function computerTarget(game, dt) {
  const ball = game.ball;
  if (game.phase !== "rally") return 0;
  if (ball.hitter === 1) {
    // Recover gradually. Switching corners should be able to beat even a fast opponent.
    const position = game.paddles[1].x;
    return position - limit(position, -0.34 * dt, 0.34 * dt);
  }
  game.reaction -= dt;
  if (game.reaction > 0) return game.paddles[1].x;
  if (game.prediction === null) {
    const arrival = (end[1] - ball.y) / ball.vy;
    game.prediction = ball.x + ball.vx * arrival + random() * game.cpu.error;
  }
  return game.prediction;
}

// Return a small event for the interface. Only a point ends a rally and changes the score.
function stepBall(ball, paddles, cpu, dt) {
  const hitter = ball.hitter;
  const receiver = 1 - hitter;
  const direction = hitter === 0 ? 1 : -1;
  const netY = table.length / 2;
  const fault = reason => ({ point: receiver, reason });
  const winner = reason => ({ point: hitter, reason });
  const validBounce = ball.serve ? 2 : 1;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt - gravity * dt * dt / 2;
  ball.vz -= gravity * dt;

  if (!ball.crossed && direction * (ball.y - netY) >= 0) {
    ball.crossed = true;
    if (ball.serve && ball.bounces !== 1) return fault("Service fault");
    if (ball.z < table.net - radius * 0.25) return fault("Into the net");
    if (ball.z < table.net + radius) {
      ball.netTouch = true;
      ball.vy *= 0.82;
      ball.vz = 0.45;
      ball.z = table.net + radius;
      return { sound: "net" };
    }
  }

  if (ball.z <= radius && ball.vz < 0) {
    if (ball.bounces === validBounce) return winner("Double bounce");
    if (Math.abs(ball.x) > table.halfWidth || ball.y < 0 || ball.y > table.length) {
      return fault("Out");
    }
    if (!ball.crossed && ball.bounces > 0) return fault("Service fault");
    if (!ball.crossed && !ball.serve) return fault("Short return");
    ball.bounces++;
    if (ball.serve && ball.netTouch && ball.bounces === 2) return { let: true };
    ball.z = radius;
    ball.vz *= -0.88;
    ball.vx *= 0.96;
    ball.vy *= 0.96;
    return { sound: "bounce" };
  }

  if (direction * (ball.y - end[receiver]) >= 0) {
    if (ball.bounces !== validBounce) return fault("Long");
    const paddle = paddles[receiver];
    if (Math.abs(ball.x - paddle.x) > reach || ball.z > 0.45) return winner("Missed return");
    ball.y = end[receiver];
    returnBall(ball, receiver, paddle, receiver === 1 && cpu);
    return { sound: "hit" };
  }
}
